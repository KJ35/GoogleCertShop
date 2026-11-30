import test from "node:test";
import assert from "node:assert/strict";
import { isWithinPastMonth, isNewRelease } from "../public/scripts/frontend/utils/release-status.js";

test("release-status.js includes dates within the past 30 days", () => {
  const today = new Date("2026-11-29T12:00:00Z");
  assert.equal(isWithinPastMonth("2026-10-30", today), true);
  assert.equal(isWithinPastMonth("2026-10-29", today), false);
  assert.equal(isWithinPastMonth("2026-11-30", today), false);
});

test("release-status.js rejects malformed dates and preserves explicit release flags", () => {
  assert.equal(isWithinPastMonth("2026-02-30", new Date("2026-03-01T00:00:00Z")), false);
  assert.equal(isNewRelease({ newRelease: true, birthDate: "2000-01-01" }), true);
  assert.equal(isNewRelease({ newRelease: false, birthDate: "2000-01-01" }), false);
});
