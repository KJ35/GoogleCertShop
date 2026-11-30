import test from "node:test";
import assert from "node:assert/strict";
import CheckoutFormPage from "../public/scripts/frontend/pages/checkout-form-page.js";

test("checkout-form-page.js saves a cart-derived order before clearing the cart", () => {
  const originalWindow = globalThis.window;
  const stored = new Map();
  const destinations = [];
  let cleared = false;
  globalThis.window = {
    sessionStorage: {
      setItem: (key, value) => stored.set(key, value)
    },
    location: { assign: url => destinations.push(url) }
  };
  try {
    const page = Object.create(CheckoutFormPage.prototype);
    page.cart = {
      getItems: () => [{ id: 4, name: "Test Shoes", price: 25, quantity: 2 }],
      getSubtotal: () => 50,
      getTax: () => 2.5,
      getTotal: () => 52.5,
      clear: () => { cleared = true; }
    };
    page.status = { textContent: "", hidden: true };
    let prevented = false;
    page.submitOrder({ preventDefault: () => { prevented = true; } });

    const order = JSON.parse(stored.get("kjs-shop-order-confirmation"));
    assert.equal(prevented, true);
    assert.equal(order.items[0].quantity, 2);
    assert.equal(order.total, 52.5);
    assert.equal(cleared, true);
    assert.deepEqual(destinations, ["../html/order-confirmation.html"]);
  } finally {
    globalThis.window = originalWindow;
  }
});

test("checkout-form-page.js blocks order submission when the cart is empty", () => {
  const originalWindow = globalThis.window;
  globalThis.window = { location: { assign() { throw new Error("should not navigate"); } } };
  try {
    const page = Object.create(CheckoutFormPage.prototype);
    page.cart = { getItems: () => [] };
    page.status = { textContent: "", hidden: true };
    let prevented = false;
    page.submitOrder({ preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(page.status.hidden, false);
    assert.match(page.status.textContent, /cart is empty/i);
  } finally {
    globalThis.window = originalWindow;
  }
});
