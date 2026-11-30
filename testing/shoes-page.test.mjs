import test from "node:test";
import assert from "node:assert/strict";
import ShoesPage from "../public/scripts/frontend/pages/shoes-page.js";
import { FakeElement, products } from "./test-helpers.mjs";

test("shoes-page.js filters product cards by a case-insensitive query", () => {
  const page = Object.create(ShoesPage.prototype);
  page.searchInput = { value: " alpha " };
  const alphaCard = new FakeElement();
  alphaCard.dataset.search = "alpha shoe";
  const betaCard = new FakeElement();
  betaCard.dataset.search = "beta hoodie";
  page.productList = { querySelectorAll: () => [alphaCard, betaCard] };
  page.searchStatus = { textContent: "" };
  page.emptyMessage = { hidden: true };
  page.filterProducts();
  assert.equal(alphaCard.hidden, false);
  assert.equal(betaCard.hidden, true);
  assert.equal(page.searchStatus.textContent, '1 result for "alpha"');
  assert.equal(page.emptyMessage.hidden, true);
});

test("shoes-page.js loads only shoe products and enables search", async () => {
  const page = Object.create(ShoesPage.prototype);
  page.databaseReader = { loadProducts: async () => products };
  page.searchInput = { disabled: true, value: "" };
  page.searchButton = { disabled: true };
  page.searchStatus = { textContent: "" };
  page.emptyMessage = { hidden: true };
  page.productList = {
    querySelectorAll: () => [],
    replaceChildren() {}
  };
  page.catalog = { renderProducts: (items, container) => {
    page.rendered = items;
    container.replaceChildren();
  } };
  await page.loadProducts();
  assert.deepEqual(page.rendered.map(product => product.category), ["shoes"]);
  assert.equal(page.searchInput.disabled, false);
  assert.equal(page.searchButton.disabled, false);
});
