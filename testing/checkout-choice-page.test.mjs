import test from "node:test";
import assert from "node:assert/strict";
import CheckoutChoicePage from "../public/scripts/frontend/pages/checkout-choice-page.js";

const profile = {
  id: "demo-user",
  firstName: "Demo",
  lastName: "Shopper",
  email: "demo@example.test",
  address: "123 Shop Street",
  cards: []
};

function setAccountApi(t, { token, response }) {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  const destinations = [];
  globalThis.window = {
    localStorage: { getItem: () => token, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null },
    location: { assign: destination => destinations.push(destination) }
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => response
  });
  t.after(() => {
    globalThis.window = originalWindow;
    globalThis.fetch = originalFetch;
  });
  return destinations;
}

test("checkout-choice-page.js sends signed-in shoppers directly to checkout details", async t => {
  const destinations = setAccountApi(t, {
    token: "session-token",
    response: { user: profile }
  });
  const page = Object.create(CheckoutChoicePage.prototype);
  page.status = { textContent: "", hidden: false };
  page.options = { hidden: true };
  page.container = { setAttribute() {} };

  await page.resolveCheckout();

  assert.deepEqual(destinations, ["../html/checkout-form.html"]);
  assert.equal(page.options.hidden, true);
});

test("checkout-choice-page.js shows guest and sign-in options without an active session", async t => {
  setAccountApi(t, { token: null, response: {} });
  const attributes = new Map();
  const page = Object.create(CheckoutChoicePage.prototype);
  page.status = { textContent: "Checking your account...", hidden: false };
  page.options = { hidden: true };
  page.container = { setAttribute: (name, value) => attributes.set(name, value) };

  await page.resolveCheckout();

  assert.equal(
    page.status.textContent,
    "No active sign-in was found for this site. Sign in here to use saved details, or continue as a guest."
  );
  assert.equal(page.status.hidden, false);
  assert.equal(page.options.hidden, false);
  assert.equal(attributes.get("aria-busy"), "false");
});
