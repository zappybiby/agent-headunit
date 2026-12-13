import { readdir, readFile, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import manifest from '../package.json' with { type: 'json' };

export const upstreamVersion = manifest.devDependencies['agent-device'];

function packageRootFromEntry(entry) {
  const directory = path.dirname(entry);
  const filename = path.basename(entry);
  if (filename === 'agent-device.mjs' && path.basename(directory) === 'bin') {
    return path.dirname(directory);
  }
  if (filename !== 'daemon.js' && filename !== 'bin.js') return;

  const src = path.basename(directory) === 'internal' ? path.dirname(directory) : directory;
  const dist = path.dirname(src);
  if (path.basename(src) === 'src' && path.basename(dist) === 'dist') return path.dirname(dist);
}

async function ifPresent(read) {
  try {
    return await read();
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
  }
}

export async function findUpstreamRuntimeRoot() {
  if (!process.argv[1]) return;
  const entry = await ifPresent(() => realpath(process.argv[1]));
  if (!entry) return;
  const launcher = packageRootFromEntry(entry);
  const roots = launcher ? [launcher] : (createRequire(entry).resolve.paths('agent-device') ?? [])
    .map((directory) => path.join(directory, 'agent-device'));
  for (const root of roots) {
    const manifest = await ifPresent(() => readFile(path.join(root, 'package.json'), 'utf8'));
    if (!manifest) continue;
    const info = JSON.parse(manifest);
    if (info.name === 'agent-device') return await realpath(root);
    return;
  }
}

// The CLI numbers its private chunks at build time. Use its own Android command scope
// and snapshot evidence store so both sides of the plugin boundary share their state.
async function loadHostRuntime(root) {
  const directory = path.join(root, 'dist', 'src');
  const files = (await readdir(directory)).filter((name) => name.endsWith('.js'));
  const markers = {
    adb: /\bimeRecoveryMarkers\s*:\s*\{/,
    android: /\bas\s+createAndroidPlatformRuntime\b/,
    mechanics: /\bas\s+runAndroidShell\b/,
    evidence: /\bscreenReaderOrder\s*:\s*\(\s*\)\s*=>/,
  };
  const modules = {};
  await Promise.all(files.map(async (file) => {
    const filename = path.join(directory, file);
    const source = await readFile(filename, 'utf8');
    for (const [key, marker] of Object.entries(markers)) {
      if (!marker.test(source)) continue;
      if (modules[key]) throw new Error(`Ambiguous agent-device module for ${key}.`);
      modules[key] = pathToFileURL(filename).href;
    }
  }));
  for (const key of Object.keys(markers)) {
    if (!modules[key]) throw new Error(`Missing agent-device module for ${key}. Tested with ${upstreamVersion}.`);
  }
  await import(modules.adb);
  const { createAndroidPlatformRuntime } = await import(modules.android);
  const { runAndroidShell, resolveAndroidApp, lowerAndroidTouchPlan } = await import(modules.mechanics);
  const evidence = await import(modules.evidence);
  const attachScreenReaderOrder = Object.values(evidence).find((fn) =>
    typeof fn === 'function' && fn.length === 2 && markers.evidence.test(fn.toString()));
  const host = { createAndroidPlatformRuntime, runAndroidShell, resolveAndroidApp, lowerAndroidTouchPlan, attachScreenReaderOrder };
  for (const [name, value] of Object.entries(host)) {
    if (typeof value !== 'function') throw new Error(`Missing agent-device export ${name}. Tested with ${upstreamVersion}.`);
  }
  return host;
}

let runtime;

export function loadUpstreamRuntime() {
  return runtime ??= loadRuntime();
}

async function loadRuntime() {
  const upstreamRoot = await findUpstreamRuntimeRoot();
  if (!upstreamRoot) throw new Error('Start the headunit provider through agent-device.');
  const [helpers, host] = await Promise.all([import('./helpers.mjs'), loadHostRuntime(upstreamRoot)]);
  return Object.freeze({ ...helpers, ...host });
}
