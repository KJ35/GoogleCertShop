import test from "node:test";
import assert from "node:assert/strict";
import Cart from "../public/scripts/frontend/data/cart.js";

class TestStorage {
  constructor() {
    this.values = new Map();
  }

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

class TestCustomEvent {
  constructor(type, { detail } = {}) {
    this.type = type;
    this.detail = detail;
  }
}

class TestWindow {
  constructor() {
    this.localStorage = new TestStorage();
    this.sessionStorage = new TestStorage();
    this.listeners = new Map();
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatchEvent(event) {
    (this.listeners.get(event.type) ?? []).forEach(listener => listener(event));
    return true;
  }
}

test("account cart sync merges guest items, restores saved items, and clears on logout", async t => {
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  const previousCustomEvent = globalThis.CustomEvent;
  const browser = new TestWindow();
  globalThis.window = browser;
  globalThis.CustomEvent = TestCustomEvent;

  const account = {
    id: "user-1",
    firstName: "Alex",
    lastName: "Shopper",
    email: "alex@example.com",
    address: "123 Main Street",
    cards: []
  };
  const serverCart = [
    { id: 1, name: "Alpha", price: 10, image: "a.png", imageAlt: "Alpha", quantity: 1 },
    { id: 2, name: "Beta", price: 20, image: "b.png", imageAlt: "Beta", quantity: 1 }
  ];
  browser.localStorage.setItem("kjs-shop-session", "account-token");
  browser.localStorage.setItem("kjs-shop-cart", JSON.stringify([
    { id: 1, name: "Alpha", price: 10, image: "a.png", imageAlt: "Alpha", quantity: 2 },
    { id: 3, name: "Gamma", price: 30, image: "c.png", imageAlt: "Gamma", quantity: 1 }
  ]));

  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/me")) {
      return { ok: true, status: 200, json: async () => ({ user: account }) };
    }
    if (options.method === "PUT") {
      serverCart.splice(0, serverCart.length, ...JSON.parse(options.body).items);
    }
    return { ok: true, status: 200, json: async () => ({ items: serverCart }) };
  };
  const visibleCart = new Cart();
  t.after(() => {
    globalThis.window = previousWindow;
    globalThis.fetch = previousFetch;
    globalThis.CustomEvent = previousCustomEvent;
  });

  const sync = await import(`../public/scripts/frontend/data/account-cart-sync.js?test=${Date.now()}`);
  sync.installAccountCartSync();
  await sync.initializeAccountCart();

  const expectedItems = [
    { id: 1, name: "Alpha", price: 10, image: "a.png", imageAlt: "Alpha", quantity: 3 },
    { id: 2, name: "Beta", price: 20, image: "b.png", imageAlt: "Beta", quantity: 1 },
    { id: 3, name: "Gamma", price: 30, image: "c.png", imageAlt: "Gamma", quantity: 1 }
  ];
  assert.deepEqual(new Cart().getItems(), expectedItems);
  assert.deepEqual(visibleCart.getItems(), expectedItems);
  assert.deepEqual(serverCart, expectedItems);
  assert.equal(browser.localStorage.getItem("kjs-shop-cart-owner"), "user-1");

  await sync.initializeAccountCart();
  assert.deepEqual(new Cart().getItems(), expectedItems);

  const cart = new Cart();
  cart.add({ id: 1, name: "Alpha", price: 10, image: "a.png", imageAlt: "Alpha" });
  await sync.flushAccountCartChanges();
  assert.equal(serverCart[0].quantity, 4);
  assert.equal(visibleCart.getItems()[0].quantity, 4);

  sync.resetAccountCartAfterSignOut();
  assert.deepEqual(new Cart().getItems(), []);
  assert.equal(browser.localStorage.getItem("kjs-shop-cart-owner"), null);
  assert.equal(serverCart[0].quantity, 4);
});
