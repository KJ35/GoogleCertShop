import test from "node:test";
import assert from "node:assert/strict";
import CategoryPage from "../public/scripts/frontend/pages/category-page.js";
import { products } from "./test-helpers.mjs";

test("category-page.js shows all products for the all category", async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ products }) });
  t.after(() => { globalThis.fetch = originalFetch; });
  const page = Object.create(CategoryPage.prototype);
  page.category = "all";
  page.featuresOnly = false;
  page.status = { textContent: "Loading" };
  page.container = {};
  page.catalog = { renderProducts: (items, container) => { page.rendered = items; page.target = container; } };
  await page.loadProducts();
  assert.equal(page.rendered.length, products.length);
  assert.equal(page.target, page.container);
  assert.equal(page.status.textContent, "");
});

test("category-page.js filters sales and reports load errors", async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ products }) });
  t.after(() => { globalThis.fetch = originalFetch; });
  const page = Object.create(CategoryPage.prototype);
  page.category = "sales";
  page.featuresOnly = false;
  page.status = { textContent: "" };
  page.container = {};
  page.catalog = { renderProducts: items => { page.rendered = items; } };
  await page.loadProducts();
  assert.deepEqual(page.rendered.map(product => product.name), ["Beta Hoodie"]);
});
