import test from "node:test";
import assert from "node:assert/strict";
import NewArrivalsPage from "../public/scripts/frontend/pages/new-arrivals-page.js";
import { products } from "./test-helpers.mjs";

test("new-arrivals-page.js renders only products marked as new", async () => {
  const page = Object.create(NewArrivalsPage.prototype);
  page.databaseReader = { loadProducts: async () => products };
  page.catalog = { renderProducts: items => { page.rendered = items; } };
  page.productList = {};
  page.status = { textContent: "Loading" };
  await page.loadProducts();
  assert.deepEqual(page.rendered.map(product => product.name), ["Beta Hoodie"]);
  assert.equal(page.status.textContent, "");
});

test("new-arrivals-page.js displays an empty state when no releases exist", async () => {
  const page = Object.create(NewArrivalsPage.prototype);
  page.databaseReader = { loadProducts: async () => [{ ...products[0], birthDate: "2000-01-01" }] };
  page.catalog = { renderProducts: items => { page.rendered = items; } };
  page.productList = {};
  page.status = { textContent: "" };
  await page.loadProducts();
  assert.equal(page.rendered.length, 0);
  assert.equal(page.status.textContent, "No new arrivals are available right now.");
});
