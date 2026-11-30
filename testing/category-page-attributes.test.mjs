import test from "node:test";
import assert from "node:assert/strict";
import { setCategoryAttributes } from "../public/scripts/frontend/utils/category-page-attributes.js";
import { FakeElement } from "./test-helpers.mjs";

test("category-page-attributes.js marks only category sections present in the page", () => {
  const originalDocument = globalThis.document;
  const shopStatus = new FakeElement();
  const shopProducts = new FakeElement();
  globalThis.document = {
    querySelector(selector) {
      return selector === "#shop-status" ? shopStatus
        : selector === "#shop-products" ? shopProducts
          : null;
    }
  };
  try {
    setCategoryAttributes();
    assert.equal(shopStatus.dataset.categoryStatus, "");
    assert.equal(shopProducts.dataset.categoryProducts, "");
    assert.equal(shopProducts.dataset.category, "all");
  } finally {
    globalThis.document = originalDocument;
  }
});
