import test from "node:test";
import assert from "node:assert/strict";
import DatabaseReader from "../public/scripts/backend/databaseReader.js";
import { products } from "./test-helpers.mjs";

function installFetch(t, handler) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  t.after(() => { globalThis.fetch = original; });
}

test("databaseReader.js validates and sorts API products alphabetically", async t => {
  installFetch(t, async () => ({ ok: true, json: async () => ({ products: [...products].reverse() }) }));
  const result = await new DatabaseReader().loadProducts();
  assert.deepEqual(result.map(product => product.name), ["Alpha Shoe", "Beta Hoodie"]);
});

test("databaseReader.js falls back to local JSON when the API is unavailable", async t => {
  const requestedUrls = [];
  installFetch(t, async url => {
    requestedUrls.push(url);
    return url === "../api/products"
      ? ({ ok: false, status: 404, statusText: "Not Found" })
      : ({ ok: true, json: async () => ({ products }) });
  });
  assert.equal((await new DatabaseReader().loadProducts()).length, 2);
  assert.deepEqual(requestedUrls, ["../api/products", "../data/products.json"]);
});

test("databaseReader.js falls back when the API returns an unusable product list", async t => {
  installFetch(t, async url => url === "../api/products"
    ? ({ ok: true, json: async () => ({ products: [] }) })
    : ({ ok: true, json: async () => ({ products }) }));
  assert.equal((await new DatabaseReader().loadProducts()).length, 2);
});

test("databaseReader.js rejects duplicate and invalid product data", async t => {
  installFetch(t, async () => ({ ok: true, json: async () => ({ products: [products[0], products[0]] }) }));
  await assert.rejects(new DatabaseReader().loadProducts(), /unique IDs/);
});

test("databaseReader.js reports errors when the API and JSON fallback both fail", async t => {
  installFetch(t, async url => url === "../api/products"
    ? ({ ok: false, status: 500, statusText: "Server Error" })
    : ({ ok: false, status: 404, statusText: "Not Found" }));
  await assert.rejects(new DatabaseReader().loadProducts(), /API error: Product API request failed.*JSON fallback error: Local product data request failed/);
});
