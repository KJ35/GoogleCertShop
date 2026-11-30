import test from "node:test";
import assert from "node:assert/strict";
import Cart from "../public/scripts/frontend/data/cart.js";
import { MemoryStorage } from "./test-helpers.mjs";

test("cart.js adds, increments, removes, and clears items", () => {
  const cart = new Cart(new MemoryStorage());
  const product = { id: 1, name: "Alpha", price: 12, image: "a.png", imageAlt: "Alpha" };
  cart.add(product, 2);
  cart.add(product, 3);
  assert.equal(cart.getCount(), 5);
  assert.equal(cart.getSubtotal(), 60);
  cart.setQuantity(1, 4);
  assert.equal(cart.getCount(), 4);
  cart.remove(1);
  assert.equal(cart.getItems().length, 0);
  cart.add(product);
  cart.clear();
  assert.equal(cart.getTotal(), 0);
});

test("cart.js rejects invalid product and quantity values", () => {
  const cart = new Cart(new MemoryStorage());
  assert.throws(() => cart.add({ id: 0, name: "bad", price: 4 }), /invalid product/i);
  assert.throws(() => cart.add({ id: 1, name: "valid", price: 4 }, 0), /invalid product/i);
});

test("cart.js ignores malformed saved cart entries", () => {
  const storage = new MemoryStorage(JSON.stringify([{ id: -1 }, { id: 2, name: "Valid", price: 5, quantity: 1 }]));
  const cart = new Cart(storage);
  assert.deepEqual(cart.getItems(), [{ id: 2, name: "Valid", price: 5, quantity: 1 }]);
});
