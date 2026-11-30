import test from "node:test";
import assert from "node:assert/strict";
import CartPage from "../public/scripts/frontend/pages/cart-page.js";
import { FakeElement } from "./test-helpers.mjs";

test("cart-page.js renders item details and totals", () => {
  const originalDocument = globalThis.document;
  const count = new FakeElement();
  globalThis.document = {
    createElement: () => new FakeElement(),
    querySelectorAll: () => [count],
    baseURI: "https://shop.test/html/cart.html"
  };
  try {
    const page = Object.create(CartPage.prototype);
    page.cart = {
      getItems: () => [{ id: 1, name: "Alpha", price: 10, quantity: 2, image: "a.png", imageAlt: "Alpha" }],
      getCount: () => 2,
      getSubtotal: () => 20,
      getTax: () => 1,
      getTotal: () => 21
    };
    page.container = new FakeElement();
    page.emptyMessage = { hidden: true };
    page.checkoutLink = new FakeElement();
    page.subtotal = {};
    page.tax = {};
    page.total = {};
    page.render();
    assert.equal(page.container.children.length, 1);
    assert.equal(page.subtotal.textContent, "$20.00");
    assert.equal(page.total.textContent, "$21.00");
    assert.equal(count.textContent, "2");
    assert.equal(page.checkoutLink.attributes["aria-disabled"], "false");
  } finally {
    globalThis.document = originalDocument;
  }
});

test("cart-page.js disables checkout when there are no items", () => {
  const originalDocument = globalThis.document;
  globalThis.document = { querySelectorAll: () => [], createElement: () => new FakeElement() };
  try {
    const page = Object.create(CartPage.prototype);
    page.cart = { getItems: () => [], getCount: () => 0, getSubtotal: () => 0, getTax: () => 0, getTotal: () => 0 };
    page.container = new FakeElement();
    page.emptyMessage = { hidden: true };
    page.checkoutLink = new FakeElement();
    page.subtotal = {};
    page.tax = {};
    page.total = {};
    page.render();
    assert.equal(page.emptyMessage.hidden, false);
    assert.equal(page.checkoutLink.attributes["aria-disabled"], "true");
    assert.equal(page.checkoutLink.classList.contains("disabled"), true);
  } finally {
    globalThis.document = originalDocument;
  }
});
