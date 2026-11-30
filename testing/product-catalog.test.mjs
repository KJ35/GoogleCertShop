import test from "node:test";
import assert from "node:assert/strict";
import ProductCatalog from "../public/scripts/frontend/components/product-catalog.js";
import { FakeElement, products } from "./test-helpers.mjs";

test("product-catalog.js creates sale and new-release cards with links and prices", () => {
  const originalDocument = globalThis.document;
  globalThis.document = {
    baseURI: "https://shop.test/html/shop.html",
    createElement: () => new FakeElement()
  };
  try {
    const catalog = new ProductCatalog();
    const saleCard = catalog.createProductCard(products[1]);
    assert.equal(saleCard.dataset.search, "beta hoodie");
    assert.equal(saleCard.children[2].children[0].textContent, "$80.00");
    assert.equal(saleCard.children[2].children[1].textContent, "$40.00");
    assert.equal(saleCard.children[2].children[2].textContent, "New Release!");

    const container = new FakeElement();
    catalog.renderProducts([products[0]], container);
    assert.equal(container.children.length, 1);
    assert.equal(container.children[0].children[2].children[0].textContent, "$100.00");
  } finally {
    globalThis.document = originalDocument;
  }
});

test("product-catalog.js opens details by mouse and keyboard", () => {
  const originalDocument = globalThis.document;
  const originalWindow = globalThis.window;
  const destinations = [];
  globalThis.document = {
    baseURI: "https://shop.test/html/shop.html",
    createElement: () => new FakeElement()
  };
  globalThis.window = { location: { assign: url => destinations.push(url) } };
  try {
    const card = new ProductCatalog().createProductCard(products[0]);
    card.listeners.click();
    let prevented = false;
    card.listeners.keydown({ key: "Enter", preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(destinations.length, 2);
    assert.equal(destinations[0], "https://shop.test/html/product.html?id=1");
  } finally {
    globalThis.document = originalDocument;
    globalThis.window = originalWindow;
  }
});
