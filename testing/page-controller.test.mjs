import test from "node:test";
import assert from "node:assert/strict";
import PageController from "../public/scripts/frontend/pages/page-controller.js";

test("page-controller.js enforces abstract methods and required elements", () => {
  assert.throws(() => new PageController(), /abstract/);
  class ConcretePage extends PageController {}
  assert.throws(() => ConcretePage.pageSelector, /must define a pageSelector/);
  const instance = Object.create(PageController.prototype);
  assert.throws(() => instance.getRequiredElement("#missing", { querySelector: () => null }), /requires #missing/);
});

test("page-controller.js initializes a subclass only when its marker exists", () => {
  const originalDocument = globalThis.document;
  let initialized = 0;
  class TestPage extends PageController {
    static get pageSelector() { return "#test"; }
    initializePage() { initialized += 1; }
  }
  try {
    globalThis.document = { querySelector: () => null };
    TestPage.initialize();
    assert.equal(initialized, 0);
    globalThis.document = { querySelector: () => ({}) };
    TestPage.initialize();
    assert.equal(initialized, 1);
  } finally {
    globalThis.document = originalDocument;
  }
});
