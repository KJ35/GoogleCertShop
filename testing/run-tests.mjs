import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const testingDirectory = fileURLToPath(new URL(".", import.meta.url));
const testFiles = readdirSync(testingDirectory)
  .filter(file => file.endsWith(".test.mjs"))
  .sort()
  .map(file => fileURLToPath(new URL(file, import.meta.url)));

if (testFiles.length === 0) {
  console.error("No test files were found.");
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...testFiles], { stdio: "inherit" });
if (result.error) {
  console.error("Unable to start the test runner:", result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
