import test from "node:test";
import assert from "node:assert/strict";
import CheckoutFormPage from "../public/scripts/frontend/pages/checkout-form-page.js";

test("checkout-form-page.js saves a cart-derived order before clearing the cart", async () => {
  const originalWindow = globalThis.window;
  const stored = new Map();
  const destinations = [];
  let cleared = false;
  globalThis.window = {
    localStorage: { getItem: () => null, removeItem() {}, setItem() {} },
    sessionStorage: {
      getItem: () => null,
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
    await page.submitOrder({ preventDefault: () => { prevented = true; } });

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

test("checkout-form-page.js blocks order submission when the cart is empty", async () => {
  const originalWindow = globalThis.window;
  globalThis.window = {
    localStorage: { getItem: () => null, removeItem() {}, setItem() {} },
    sessionStorage: { getItem: () => null, removeItem() {}, setItem() {} },
    location: { assign() { throw new Error("should not navigate"); } }
  };
  try {
    const page = Object.create(CheckoutFormPage.prototype);
    page.cart = { getItems: () => [] };
    page.status = { textContent: "", hidden: true };
    let prevented = false;
    await page.submitOrder({ preventDefault: () => { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(page.status.hidden, false);
    assert.match(page.status.textContent, /cart is empty/i);
  } finally {
    globalThis.window = originalWindow;
  }
});

test("checkout-form-page.js prefills saved contact and delivery details only", async t => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  globalThis.window = {
    localStorage: { getItem: () => "session-token", setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      user: {
        id: "demo-user",
        firstName: "Demo",
        lastName: "Shopper",
        email: "demo@example.test",
        address: "123 Shop Street",
        cards: [{
          id: "demo-card",
          brand: "Visa",
          last4: "4242",
          expirationMonth: 12,
          expirationYear: 2030
        }]
      }
    })
  });
  t.after(() => {
    globalThis.window = originalWindow;
    globalThis.fetch = originalFetch;
  });

  const fields = new Map([
    ["#checkout-first-name", { value: "Already entered" }],
    ["#checkout-last-name", { value: "" }],
    ["#checkout-email", { value: "" }],
    ["#checkout-address", { value: "" }],
    ["#card-number", { value: "" }],
    ["#expiry-date", { value: "" }],
    ["#security-code", { value: "" }]
  ]);
  const page = Object.create(CheckoutFormPage.prototype);
  page.form = { querySelector: selector => fields.get(selector) };
  page.status = { textContent: "", hidden: true };

  await page.populateSavedDetails();

  assert.equal(fields.get("#checkout-first-name").value, "Already entered");
  assert.equal(fields.get("#checkout-last-name").value, "Shopper");
  assert.equal(fields.get("#checkout-email").value, "demo@example.test");
  assert.equal(fields.get("#checkout-address").value, "123 Shop Street");
  assert.equal(fields.get("#card-number").value, "");
  assert.equal(fields.get("#expiry-date").value, "");
  assert.equal(fields.get("#security-code").value, "");
  assert.equal(page.status.hidden, false);
});

test("checkout-form-page.js explains when no account is signed in on this site", async t => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  globalThis.window = {
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }
  };
  globalThis.fetch = async () => {
    throw new Error("No API request should be made without a session.");
  };
  t.after(() => {
    globalThis.window = originalWindow;
    globalThis.fetch = originalFetch;
  });

  const page = Object.create(CheckoutFormPage.prototype);
  page.status = { textContent: "", hidden: true };

  await page.populateSavedDetails();

  assert.equal(page.status.hidden, false);
  assert.match(page.status.textContent, /no account is signed in on this site/i);
});
