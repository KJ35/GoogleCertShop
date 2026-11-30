import test from "node:test";
import assert from "node:assert/strict";
import OrderConfirmationPage from "../public/scripts/frontend/pages/order-confirmation-page.js";
import { FakeElement } from "./test-helpers.mjs";

test("order-confirmation-page.js renders actual cart items and saved totals", () => {
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => new FakeElement() };
  try {
    const page = Object.create(OrderConfirmationPage.prototype);
    page.items = new FakeElement();
    page.details = { hidden: true };
    page.subtotal = {};
    page.tax = {};
    page.total = {};
    page.priceFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
    const order = {
      items: [
        { id: 1, name: "Alpha Shoe", price: 30, quantity: 2 },
        { id: 2, name: "Beta Hoodie", price: 45, quantity: 1 }
      ],
      subtotal: 105,
      tax: 5.59,
      total: 110.59
    };

    assert.equal(page.isValidOrder(order), true);
    page.render(order);
    assert.equal(page.items.children.length, 2);
    assert.equal(page.items.children[0].children[0].textContent, "2 × Alpha Shoe");
    assert.equal(page.items.children[0].children[1].textContent, "$60.00");
    assert.equal(page.subtotal.textContent, "$105.00");
    assert.equal(page.tax.textContent, "$5.59");
    assert.equal(page.total.textContent, "$110.59");
    assert.equal(page.details.hidden, false);
  } finally {
    globalThis.document = originalDocument;
  }
});

test("order-confirmation-page.js rejects empty and malformed order summaries", () => {
  const page = Object.create(OrderConfirmationPage.prototype);
  assert.equal(page.isValidOrder({ items: [], subtotal: 0, tax: 0, total: 0 }), false);
  assert.equal(page.isValidOrder({ items: [{ id: 1 }], subtotal: 0, tax: 0, total: 0 }), false);
});
