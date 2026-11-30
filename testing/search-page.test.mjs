import test from "node:test";
import assert from "node:assert/strict";
import SearchPage from "../public/scripts/frontend/pages/search-page.js";
import { products } from "./test-helpers.mjs";

test("search-page.js displays matching products and result count", () => {
  const page = Object.create(SearchPage.prototype);
  page.searchInput = { value: "beta" };
  page.products = products;
  page.catalog = { renderProducts: items => { page.rendered = items; } };
  page.productList = {};
  page.searchStatus = { textContent: "" };
  page.searchPrompt = { hidden: false };
  page.promptHeading = { textContent: "" };
  page.promptMessage = { textContent: "" };
  page.filterProducts();
  assert.deepEqual(page.rendered.map(product => product.name), ["Beta Hoodie"]);
  assert.equal(page.searchStatus.textContent, '1 result for "beta"');
  assert.equal(page.searchPrompt.hidden, true);
});

test("search-page.js shows the empty-query prompt", () => {
  const page = Object.create(SearchPage.prototype);
  page.searchInput = { value: " " };
  page.products = products;
  page.catalog = { renderProducts: items => { page.rendered = items; } };
  page.productList = {};
  page.searchStatus = { textContent: "" };
  page.searchPrompt = { hidden: true };
  page.promptHeading = { textContent: "" };
  page.promptMessage = { textContent: "" };
  page.filterProducts();
  assert.equal(page.rendered.length, 0);
  assert.equal(page.searchPrompt.hidden, false);
});
