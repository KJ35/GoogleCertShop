import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("every storefront page provides a shopping-cart link", () => {
  const htmlDirectory = fileURLToPath(new URL("../public/html/", import.meta.url));
  const htmlFiles = readdirSync(htmlDirectory).filter(file => file.endsWith(".html"));

  for (const file of htmlFiles) {
    const markup = readFileSync(new URL(`../public/html/${file}`, import.meta.url), "utf8");
    assert.match(
      markup,
      /<a\b[^>]*href="(?:\.\.\/html\/)?cart\.html"[^>]*aria-label="Shopping cart"|<a\b[^>]*aria-label="Shopping cart"[^>]*href="(?:\.\.\/html\/)?cart\.html"/i,
      `${file} should link its shopping-cart icon to the cart page`
    );
  }
});
