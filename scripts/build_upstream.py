"""Bundle the provider helpers that agent-device no longer ships with its CLI."""

import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from urllib.request import urlopen


def build_upstream(version):
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError("Expected a stable agent-device version.")
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        raise OSError("npm was not found on PATH.")
    with TemporaryDirectory() as temporary:
        url = f"https://codeload.github.com/callstack/agent-device/tar.gz/refs/tags/v{version}"
        with urlopen(url, timeout=90) as response, tarfile.open(fileobj=response, mode="r|gz") as archive:
            for item in archive:
                name = item.name.partition("/")[2]
                if not item.isfile() or name.endswith(".test.ts") or "/__tests__/" in name:
                    continue
                if name == "LICENSE" or (name.startswith(("packages/", "src/")) and name.endswith((".ts", "/package.json"))):
                    archive.extract(item, temporary, filter="data")
        root = Path(temporary) / f"agent-device-{version}"
        # Resolve workspace imports through the package exports without installing the CLI's dev tools.
        paths = {}
        for manifest in root.glob("packages/*/package.json"):
            package = json.loads(manifest.read_text("utf-8"))
            for key, entry in package.get("exports", {}).items():
                target = entry if isinstance(entry, str) else entry.get("default")
                if target:
                    source = (manifest.parent / target).relative_to(root)
                    paths[package["name"] + key[1:]] = ["./" + source.as_posix()]
        (root / "tsconfig.json").write_text(json.dumps({"compilerOptions": {"paths": paths}}), "utf-8")
        shutil.copyfile(Path(__file__).with_name("upstream.mjs"), root / "headunit.mjs")
        subprocess.run([npm, "exec", "--yes", "--ignore-scripts", "--package=esbuild@0.28.2", "--",
                        "esbuild", "headunit.mjs", "--bundle", "--tsconfig=tsconfig.json", "--platform=node",
                        "--target=node22", "--format=esm", "--outfile=helpers.mjs"], cwd=root, check=True)
        return b"/*!\n" + (root / "LICENSE").read_bytes() + b"*/\n" + (root / "helpers.mjs").read_bytes()
