import test from "node:test";
import assert from "node:assert/strict";

test("main.js initializes safely when page-specific elements are absent", async t => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  globalThis.document = {
    querySelector: () => null,
    querySelectorAll: () => []
  };
  globalThis.window = {
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    addEventListener() {}
  };
  t.after(() => {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
  });

  await import(`../public/scripts/frontend/main.js?test=${Date.now()}`);
  assert.ok(true);
});
