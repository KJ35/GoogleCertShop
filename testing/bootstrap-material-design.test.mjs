import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("bootstrap-material-design.js parses as valid JavaScript", () => {
  const source = fileURLToPath(new URL("../public/scripts/frontend/vendor/bootstrap-material-design.js", import.meta.url));
  const result = spawnSync(process.execPath, ["--check", source], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});
