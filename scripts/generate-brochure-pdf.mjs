// The public PDF is supplied by the owner. The legacy export command is read-only.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkBrochurePdfs } from "./check-brochure-pdfs.mjs";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));

function pythonExecutable() {
  const bundled = join(
    homedir(),
    ".cache",
    "codex-runtimes",
    "codex-primary-runtime",
    "dependencies",
    "python",
    process.platform === "win32" ? "python.exe" : "bin/python3",
  );
  for (const cmd of [
    process.env.BROCHURE_PYTHON,
    existsSync(bundled) && bundled,
    "python3",
    "python",
    "py",
  ].filter(Boolean)) {
    const r = spawnSync(cmd, ["-c", "import pypdf"], {
      stdio: "ignore",
      windowsHide: true,
    });
    if (r.status === 0) return cmd;
  }
  throw Error("Set BROCHURE_PYTHON to a Python interpreter with pypdf.");
}

const args = process.argv.slice(2);
const installing = args.length === 2 && args[0] === "--install";
if (args.length && !installing) {
  throw Error(
    'To replace the Spanish download, run pnpm brochure:install "approved.pdf"',
  );
}
const result = spawnSync(
  pythonExecutable(),
  ["scripts/validate-brochure-pdf.py", ...args],
  { stdio: "inherit", windowsHide: true },
);
if (result.status !== 0) process.exit(1);
await checkBrochurePdfs();
console.log(
  installing
    ? "Installed and verified the supplied Spanish PDF."
    : "The Spanish PDF is managed manually. Validation completed without generating a file.",
);
