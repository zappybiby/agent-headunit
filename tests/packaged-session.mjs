import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { default: headunit } = await import(pathToFileURL(require.resolve("agent-headunit/agent-device")));

test("the installed provider opens a projection, reads a button, taps it and releases both devices", async (t) => {
  const backend = fileURLToPath(new URL("./windows/projection_fixture.py", import.meta.url));
  const { apiVersion, contributes: [plugin] } = headunit({ backend });
  assert.equal(apiVersion, 3);
  assert.equal(plugin.kind, "provider");
  assert.equal(plugin.provider, "headunit");
  const { runtime } = await plugin.setup({
    clientVersion: process.env.STOCK_VERSION, env: process.env,
    createError: (code, message, details) => Object.assign(new Error(message), { code, details }),
  });
  t.after(() => runtime.shutdown());
  const lease = { leaseProvider: "headunit", leaseId: "projection-test", runId: "ci" };
  await runtime.leaseLifecycle.allocate(lease);
  const [device] = await runtime.deviceInventoryProvider(lease);
  const driver = runtime.getInteractor(device);
  const { nodes: [button] } = await driver.snapshot();
  assert.equal(button.label, "Play music");
  await driver.tap(75, 75);
  const result = await runtime.leaseLifecycle.release(lease);
  assert.equal(result.release, "confirmed");
  assert.deepEqual(result.provider.warnings ?? [], []);
  assert.deepEqual(await runtime.deviceInventoryProvider(lease), []);
});
