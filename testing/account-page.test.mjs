import test from "node:test";
import assert from "node:assert/strict";
import AccountPage from "../public/scripts/frontend/pages/account-page.js";
import {
  createAccount,
  loadCurrentAccountProfile,
  loadAccountCart,
  signInToAccount,
  signOutOfAccount,
  saveAccountCart,
  updateAccountAddress,
  changeAccountPassword,
  saveDemoCard,
  removeDemoCard
} from "../public/scripts/frontend/data/account-profile.js";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

function installBrowserGlobals(t) {
  const previousWindow = globalThis.window;
  const previousFetch = globalThis.fetch;
  const previousDocument = globalThis.document;
  globalThis.window = {
    localStorage: createStorage(),
    sessionStorage: createStorage()
  };
  globalThis.document = {
    createElement(tagName) {
      return {
        tagName,
        textContent: "",
        children: [],
        attributes: {},
        listeners: {},
        setAttribute(name, value) { this.attributes[name] = value; },
        addEventListener(type, handler) { this.listeners[type] = handler; },
        append(...children) { this.children.push(...children); }
      };
    }
  };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    globalThis.fetch = previousFetch;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
}

function response(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() { return body; }
  };
}

test("account API client creates account without persisting the password in the browser", async t => {
  installBrowserGlobals(t);
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return response({
      sessionToken: "opaque-token",
      user: {
        id: "user-1",
        firstName: "Alex",
        lastName: "Shopper",
        email: "alex@example.com",
        address: "123 Main Street",
        cards: []
      }
    }, 201);
  };

  const user = await createAccount({
    firstName: "Alex",
    lastName: "Shopper",
    email: "alex@example.com",
    address: "123 Main Street",
    password: "example-password"
  });

  assert.equal(request.url, "../api/accounts/signup");
  assert.equal(request.options.method, "POST");
  assert.equal(JSON.parse(request.options.body).password, "example-password");
  assert.deepEqual(user, {
    id: "user-1",
    firstName: "Alex",
    lastName: "Shopper",
    email: "alex@example.com",
    address: "123 Main Street",
    cards: []
  });
  assert.equal(window.localStorage.getItem("kjs-shop-session"), "opaque-token");
});

test("account API client loads and signs out the currently authenticated user", async t => {
  installBrowserGlobals(t);
  window.sessionStorage.setItem("kjs-shop-session", "opaque-token");
  const requested = [];
  globalThis.fetch = async (url, options) => {
    requested.push({ url, options });
    return response(url.endsWith("/me")
      ? {
        user: {
          id: "user-1",
          firstName: "Alex",
          lastName: "Shopper",
          email: "alex@example.com",
          address: "123 Main Street",
          cards: [{ id: "card-1", brand: "Visa", last4: "4242", expirationMonth: 10, expirationYear: 2030 }]
        }
      }
      : { signedOut: true });
  };

  const page = Object.create(AccountPage.prototype);
  page.status = { textContent: "", hidden: false };
  page.details = { hidden: true };
  page.emptyState = { hidden: true };
  page.name = { textContent: "" };
  page.email = { textContent: "" };
  page.address = { textContent: "" };
  page.addressInput = { value: "" };
  page.addressForm = { addEventListener() {} };
  page.cardForm = { addEventListener() {} };
  page.passwordForm = { addEventListener() {} };
  page.cardList = {
    hidden: true,
    items: [],
    replaceChildren() { this.items = []; },
    append(item) { this.items.push(item); }
  };
  page.cardsEmpty = { hidden: true };
  page.currentPassword = { value: "" };
  page.newPassword = { value: "" };
  page.confirmPassword = { value: "" };
  page.addressStatus = { textContent: "" };
  page.passwordStatus = { textContent: "" };
  page.signOutButton = { addEventListener(type, handler) { this.signOut = handler; } };
  page.initializePage();
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(page.name.textContent, "Alex Shopper");
  assert.equal(page.email.textContent, "alex@example.com");
  assert.equal(page.address.textContent, "123 Main Street");
  assert.equal(page.addressInput.value, "123 Main Street");
  assert.equal(page.cardsEmpty.hidden, true);
  assert.equal(page.cardList.hidden, false);
  assert.equal(page.cardList.items[0].children[0].textContent, "Visa ending in 4242 - Expires 10/2030");
  assert.equal(page.cardList.items[0].children[1].textContent, "Remove");
  assert.equal(page.cardList.items[0].children[1].attributes["aria-label"], "Remove Visa ending in 4242");
  assert.equal(page.details.hidden, false);
  assert.equal(requested[0].options.headers.Authorization, "Bearer opaque-token");
  assert.equal(window.localStorage.getItem("kjs-shop-session"), "opaque-token");

  await page.signOut();
  assert.equal(page.details.hidden, true);
  assert.equal(page.emptyState.hidden, false);
  assert.equal(window.sessionStorage.getItem("kjs-shop-session"), null);
  assert.equal(requested[1].url, "../api/accounts/signout");
});

test("account API client loads and saves the authenticated user's cart", async t => {
  installBrowserGlobals(t);
  window.localStorage.setItem("kjs-shop-session", "opaque-token");
  const savedItems = [{
    id: 8,
    name: "Demo Shoes",
    price: 64.5,
    image: "Images/demo-shoes.png",
    imageAlt: "Demo Shoes",
    quantity: 2
  }];
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return response({ items: savedItems });
  };

  assert.deepEqual(await loadAccountCart(), savedItems);
  assert.deepEqual(await saveAccountCart(savedItems), savedItems);
  assert.equal(requests[0].url, "../api/accounts/cart");
  assert.equal(requests[0].options.headers.Authorization, "Bearer opaque-token");
  assert.equal(requests[1].options.method, "PUT");
  assert.deepEqual(JSON.parse(requests[1].options.body), { items: savedItems });
});

test("account API client updates address and changes password using the current session", async t => {
  installBrowserGlobals(t);
  window.sessionStorage.setItem("kjs-shop-session", "opaque-token");
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    return response(url.endsWith("/address")
      ? { user: { id: "user-1", firstName: "Alex", lastName: "Shopper", email: "alex@example.com", address: "456 New Street", cards: [] } }
      : { passwordChanged: true });
  };

  const profile = await updateAccountAddress("456 New Street");
  await changeAccountPassword("current-password", "new-password");

  assert.equal(profile.address, "456 New Street");
  assert.equal(requests[0].url, "../api/accounts/address");
  assert.equal(requests[0].options.method, "PATCH");
  assert.equal(JSON.parse(requests[0].options.body).address, "456 New Street");
  assert.equal(requests[0].options.headers.Authorization, "Bearer opaque-token");
  assert.equal(requests[1].url, "../api/accounts/password");
  assert.equal(requests[1].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    currentPassword: "current-password",
    newPassword: "new-password"
  });
  assert.equal(requests[1].options.headers.Authorization, "Bearer opaque-token");
});

test("account API client saves and removes demo cards using the current session", async t => {
  installBrowserGlobals(t);
  window.sessionStorage.setItem("kjs-shop-session", "opaque-token");
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    const cards = options.method === "DELETE"
      ? []
      : [{ id: "card-1", brand: "Visa", last4: "4242", expirationMonth: 12, expirationYear: 2030 }];
    return response({
      user: {
        id: "user-1",
        firstName: "Alex",
        lastName: "Shopper",
        email: "alex@example.com",
        address: "123 Main Street",
        cards
      }
    }, options.method === "POST" ? 201 : 200);
  };

  const card = { brand: "Visa", last4: "4242", expirationMonth: 12, expirationYear: 2030 };
  const profile = await saveDemoCard(card);
  await removeDemoCard(profile.cards[0].id);

  assert.equal(requests[0].url, "../api/accounts/cards");
  assert.equal(requests[0].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[0].options.body), card);
  assert.equal(requests[0].options.headers.Authorization, "Bearer opaque-token");
  assert.equal(requests[1].options.method, "DELETE");
  assert.deepEqual(JSON.parse(requests[1].options.body), { id: "card-1" });
  assert.equal(requests[1].options.headers.Authorization, "Bearer opaque-token");
});

test("account page saves and removes demo cards", async t => {
  installBrowserGlobals(t);
  window.sessionStorage.setItem("kjs-shop-session", "opaque-token");
  const requests = [];
  globalThis.fetch = async (url, options) => {
    requests.push({ url, options });
    const cards = options.method === "DELETE"
      ? []
      : [{ id: "card-1", brand: "Visa", last4: "4242", expirationMonth: 12, expirationYear: 2030 }];
    return response({
      user: {
        id: "user-1",
        firstName: "Alex",
        lastName: "Shopper",
        email: "alex@example.com",
        address: "123 Main Street",
        cards
      }
    }, options.method === "POST" ? 201 : 200);
  };
  const page = Object.create(AccountPage.prototype);
  page.cardBrand = { value: "Visa" };
  page.cardLast4 = { value: "4242" };
  page.cardExpiration = { value: "12/30" };
  page.cardForm = { reset() { this.wasReset = true; } };
  page.cardStatus = { textContent: "" };
  page.cardList = {
    hidden: true,
    items: [],
    replaceChildren() { this.items = []; },
    append(item) { this.items.push(item); }
  };
  page.cardsEmpty = { hidden: true };

  await page.saveCard();
  assert.equal(page.cardStatus.textContent, "Demo card saved.");
  assert.equal(page.cardForm.wasReset, true);
  assert.equal(page.cardList.items.length, 1);
  assert.equal(page.cardsEmpty.hidden, true);
  assert.deepEqual(JSON.parse(requests[0].options.body), {
    brand: "Visa",
    last4: "4242",
    expirationMonth: 12,
    expirationYear: 2030
  });

  await page.removeCard("card-1");
  assert.equal(page.cardStatus.textContent, "Card removed.");
  assert.equal(page.cardList.items.length, 0);
  assert.equal(page.cardsEmpty.hidden, false);
  assert.equal(requests[1].options.method, "DELETE");
});

test("account page rejects an invalid MM/YY expiry before saving", async t => {
  installBrowserGlobals(t);
  let requestMade = false;
  globalThis.fetch = async () => {
    requestMade = true;
    return response({});
  };
  const page = Object.create(AccountPage.prototype);
  page.cardExpiration = { value: "13/30" };
  page.cardStatus = { textContent: "" };

  await page.saveCard();

  assert.equal(page.cardStatus.textContent, "Enter the expiry as MM/YY, for example 08/30.");
  assert.equal(requestMade, false);
});

test("account page validates password confirmation and clears fields after success", async t => {
  installBrowserGlobals(t);
  window.sessionStorage.setItem("kjs-shop-session", "opaque-token");
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return response({ passwordChanged: true });
  };
  const page = Object.create(AccountPage.prototype);
  page.currentPassword = { value: "current-password" };
  page.newPassword = { value: "new-password" };
  page.confirmPassword = { value: "does-not-match" };
  page.passwordStatus = { textContent: "" };

  await page.updatePassword();
  assert.equal(page.passwordStatus.textContent, "The new passwords do not match.");
  assert.equal(request, undefined);

  page.confirmPassword.value = "new-password";
  await page.updatePassword();
  assert.equal(request.url, "../api/accounts/password");
  assert.equal(request.options.method, "POST");
  assert.equal(page.passwordStatus.textContent, "Password updated.");
  assert.equal(page.currentPassword.value, "");
  assert.equal(page.newPassword.value, "");
  assert.equal(page.confirmPassword.value, "");
});

test("account API client handles sign-in failures and expired sessions", async t => {
  installBrowserGlobals(t);
  let lastRequest;
  globalThis.fetch = async (url, options) => {
    lastRequest = { url, options };
    return response({ error: "Email or password is incorrect." }, 401);
  };

  await assert.rejects(signInToAccount("alex@example.com", "wrong-password"), /incorrect/);
  assert.equal(lastRequest.url, "../api/accounts/signin");
  assert.equal(window.sessionStorage.getItem("kjs-shop-session"), null);

  window.sessionStorage.setItem("kjs-shop-session", "expired-token");
  assert.equal(await loadCurrentAccountProfile(), null);
  assert.equal(window.sessionStorage.getItem("kjs-shop-session"), null);

  await signOutOfAccount();
  assert.equal(window.sessionStorage.getItem("kjs-shop-session"), null);
});

test("account API client explains when the local emulator is unreachable", async t => {
  installBrowserGlobals(t);
  globalThis.fetch = async () => {
    throw new TypeError("fetch failed");
  };

  await assert.rejects(
    createAccount({
      firstName: "Alex",
      lastName: "Shopper",
      email: "alex@example.com",
      address: "123 Main Street",
      password: "example-password"
    }),
    /Start the Firebase Hosting and Functions emulators/
  );
});

test("account API client explains when the server returns a non-JSON account response", async t => {
  installBrowserGlobals(t);
  globalThis.fetch = async () => ({
    status: 200,
    async json() { throw new SyntaxError("Unexpected token"); }
  });

  await assert.rejects(
    createAccount({
      firstName: "Alex",
      lastName: "Shopper",
      email: "alex@example.com",
      address: "123 Main Street",
      password: "example-password"
    }),
    /open the site through the Hosting emulator/
  );
});
