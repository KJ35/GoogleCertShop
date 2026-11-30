import test from "node:test";
import assert from "node:assert/strict";
import HomePage from "../public/scripts/frontend/pages/home-page.js";

test("home-page.js navigates its Shoes link to the linked catalog", () => {
  const originalWindow = globalThis.window;
  const destinations = [];
  globalThis.window = { location: { assign: url => destinations.push(url) } };
  try {
    const page = Object.create(HomePage.prototype);
    page.shoesLink = { href: "/html/shoes.html" };
    page.goToShoesPage();
    assert.deepEqual(destinations, ["/html/shoes.html"]);
  } finally {
    globalThis.window = originalWindow;
  }
});
