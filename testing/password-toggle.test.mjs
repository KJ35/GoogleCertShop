import test from "node:test";
import assert from "node:assert/strict";
import { initializePasswordToggles } from "../public/scripts/frontend/utils/password-toggle.js";

test("password-toggle.js reveals and hides password fields accessibly", () => {
  const attributes = {
    "aria-controls": "password",
    "aria-label": "Show password",
    "aria-pressed": "false"
  };
  const input = { type: "password" };
  const toggle = {
    getAttribute(name) { return attributes[name]; },
    setAttribute(name, value) { attributes[name] = value; },
    addEventListener(type, handler) { this.click = handler; }
  };
  const root = {
    querySelectorAll: selector => selector === ".password-toggle" ? [toggle] : [],
    getElementById: id => id === "password" ? input : null
  };

  initializePasswordToggles(root);
  toggle.click();
  assert.equal(input.type, "text");
  assert.equal(attributes["aria-pressed"], "true");
  assert.equal(attributes["aria-label"], "Hide password");

  toggle.click();
  assert.equal(input.type, "password");
  assert.equal(attributes["aria-pressed"], "false");
  assert.equal(attributes["aria-label"], "Show password");
});
