import test from "node:test";
import assert from "node:assert/strict";
import ProductDetailPage from "../public/scripts/frontend/pages/product-detail-page.js";
import { FakeElement, MemoryStorage, products } from "./test-helpers.mjs";

test("product-detail-page.js loads product information and adds selected quantity without navigating", async t => {
  const originals = {
    document: globalThis.document,
    window: globalThis.window,
    fetch: globalThis.fetch,
    requestAnimationFrame: globalThis.requestAnimationFrame
  };
  const storage = new MemoryStorage();
  const elements = new Map([
    ["#product-detail-image", new FakeElement()],
    ["#product-detail-name", new FakeElement()],
    ["#product-detail-description", new FakeElement()],
    ["#product-detail-price", new FakeElement()],
    ["#product-detail-original", new FakeElement()],
    ["#product-back", new FakeElement()]
  ]);
  const destinations = [];
  globalThis.document = {
    baseURI: "https://shop.test/html/product.html",
    querySelector: selector => elements.get(selector)
  };
  globalThis.window = {
    location: { search: "?id=1", assign: url => destinations.push(url) },
    localStorage: storage,
    dispatchEvent() {},
    setTimeout: () => 1,
    clearTimeout() {}
  };
  globalThis.requestAnimationFrame = callback => callback();
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ products }) });
  t.after(() => {
    globalThis.document = originals.document;
    globalThis.window = originals.window;
    globalThis.fetch = originals.fetch;
    globalThis.requestAnimationFrame = originals.requestAnimationFrame;
  });

  const page = Object.create(ProductDetailPage.prototype);
  page.status = new FakeElement();
  page.detail = new FakeElement();
  page.quantityInput = Object.assign(new FakeElement(), { value: "3", reportValidity: () => true });
  page.addButton = new FakeElement();
  page.addConfirmation = new FakeElement();
  page.confirmationTimeout = null;
  page.confirmationHideTimeout = null;
  await page.loadProduct();

  assert.equal(elements.get("#product-detail-name").textContent, "Alpha Shoe");
  page.addButton.listeners.click();
  assert.equal(JSON.parse(storage.value)[0].quantity, 3);
  assert.equal(page.addConfirmation.textContent, "3 × Alpha Shoe added to your cart.");
  assert.deepEqual(destinations, []);
});
