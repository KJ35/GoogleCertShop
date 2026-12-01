import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createAccountsApiHandler } = require("../functions/accountsApi.js");

function createResponse() {
  return {
    statusCode: null,
    headers: {},
    body: null,
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

async function callApi(handler, { path: requestPath, method = "GET", body, token } = {}) {
  const response = createResponse();
  await handler({
    path: requestPath,
    method,
    body,
    headers: token ? { authorization: `Bearer ${token}` } : {}
  }, response);
  return response;
}

async function withApi(run) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "google-cert-shop-accounts-"));
  const dataFile = path.join(directory, "private", "users.json");
  const errors = [];
  const handler = createAccountsApiHandler({
    dataFile,
    enabled: true,
    logger: { error(...args) { errors.push(args); } }
  });

  try {
    await run({ handler, dataFile, errors });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const accountDetails = {
  firstName: "Alex",
  lastName: "Shopper",
  email: "Alex@example.com",
  address: "123 Main Street",
  password: "example-password",
  creditCard: "4111111111111111",
  cvv: "123"
};

test("accountsApi.js stores a private password hash and returns an authenticated profile", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const signup = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });

    assert.equal(signup.statusCode, 201);
    assert.equal(signup.headers["Cache-Control"], "no-store");
    assert.equal(signup.body.user.email, "alex@example.com");
    assert.equal(signup.body.user.address, accountDetails.address);
    assert.deepEqual(signup.body.user.cards, []);
    assert.equal("passwordHash" in signup.body.user, false);
    assert.equal("creditCard" in signup.body.user, false);

    const databaseContents = await readFile(dataFile, "utf8");
    const database = JSON.parse(databaseContents);
    assert.equal(database.users.length, 1);
    assert.deepEqual(database.users[0].paymentMethods, []);
    assert.deepEqual(database.users[0].cart, []);
    assert.notEqual(database.users[0].passwordHash, accountDetails.password);
    assert.equal(database.users[0].creditCard, undefined);
    assert.equal(database.users[0].cvv, undefined);
    assert.equal(databaseContents.includes(accountDetails.password), false);
    assert.equal(databaseContents.includes(accountDetails.creditCard), false);
    assert.equal((await stat(dataFile)).mode & 0o777, 0o600);

    const currentUser = await callApi(handler, {
      path: "/api/accounts/me",
      token: signup.body.sessionToken
    });
    assert.equal(currentUser.statusCode, 200);
    assert.deepEqual(currentUser.body.user, signup.body.user);

    const signedOut = await callApi(handler, {
      path: "/api/accounts/signout",
      method: "POST",
      token: signup.body.sessionToken
    });
    assert.equal(signedOut.statusCode, 200);
    const unauthorized = await callApi(handler, {
      path: "/api/accounts/me",
      token: signup.body.sessionToken
    });
    assert.equal(unauthorized.statusCode, 401);
  });
});

test("accountsApi.js saves carts per user and preserves them after sign-out", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const firstUser = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    const secondUser = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: { ...accountDetails, email: "other@example.com" }
    });
    const items = [{
      id: 8,
      name: "Demo Shoes",
      price: 64.5,
      image: "Images/demo-shoes.png",
      imageAlt: "Demo Shoes",
      quantity: 2
    }];

    const saved = await callApi(handler, {
      path: "/api/accounts/cart",
      method: "PUT",
      token: firstUser.body.sessionToken,
      body: { items }
    });
    assert.equal(saved.statusCode, 200);
    assert.deepEqual(saved.body.items, items);

    const loaded = await callApi(handler, {
      path: "/api/accounts/cart",
      token: firstUser.body.sessionToken
    });
    assert.deepEqual(loaded.body.items, items);

    const otherCart = await callApi(handler, {
      path: "/api/accounts/cart",
      token: secondUser.body.sessionToken
    });
    assert.deepEqual(otherCart.body.items, []);

    const invalid = await callApi(handler, {
      path: "/api/accounts/cart",
      method: "PUT",
      token: firstUser.body.sessionToken,
      body: { items: [{ ...items[0], quantity: 0 }] }
    });
    assert.equal(invalid.statusCode, 400);

    await callApi(handler, {
      path: "/api/accounts/signout",
      method: "POST",
      token: firstUser.body.sessionToken
    });
    const savedDatabase = JSON.parse(await readFile(dataFile, "utf8"));
    assert.deepEqual(savedDatabase.users[0].cart, items);
    const unauthorized = await callApi(handler, {
      path: "/api/accounts/cart",
      token: firstUser.body.sessionToken
    });
    assert.equal(unauthorized.statusCode, 401);
  });
});

test("accountsApi.js verifies passwords and rejects duplicate or invalid accounts", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const invalid = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: { ...accountDetails, password: "short" }
    });
    assert.equal(invalid.statusCode, 400);

    const signup = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    const duplicate = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    assert.equal(duplicate.statusCode, 409);

    const badPassword = await callApi(handler, {
      path: "/api/accounts/signin",
      method: "POST",
      body: { email: accountDetails.email, password: "incorrect-password" }
    });
    assert.equal(badPassword.statusCode, 401);

    const signin = await callApi(handler, {
      path: "/api/accounts/signin",
      method: "POST",
      body: { email: accountDetails.email, password: accountDetails.password }
    });
    assert.equal(signin.statusCode, 200);
    assert.equal(signin.body.user.id, signup.body.user.id);
    assert.equal(JSON.parse(await readFile(dataFile, "utf8")).users.length, 1);
  });
});

test("accountsApi.js updates the address and returns only masked card summaries", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const signup = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    const database = JSON.parse(await readFile(dataFile, "utf8"));
    database.users[0].paymentMethods = [{
      brand: "Visa",
      last4: "4242",
      expirationMonth: 10,
      expirationYear: 2030,
      cardNumber: "4111111111111111",
      cvv: "123"
    }];
    await writeFile(dataFile, JSON.stringify(database));

    const updated = await callApi(handler, {
      path: "/api/accounts/address",
      method: "PATCH",
      token: signup.body.sessionToken,
      body: { address: "456 New Street" }
    });
    assert.equal(updated.statusCode, 200);
    assert.equal(updated.body.user.address, "456 New Street");
    assert.deepEqual(updated.body.user.cards, [{
      id: "legacy-0-visa-4242-10-2030",
      brand: "Visa",
      last4: "4242",
      expirationMonth: 10,
      expirationYear: 2030
    }]);
    assert.equal(JSON.stringify(updated.body).includes("4111111111111111"), false);
    assert.equal(JSON.stringify(updated.body).includes("cvv"), false);
    assert.equal(JSON.parse(await readFile(dataFile, "utf8")).users[0].address, "456 New Street");

    const invalidAddress = await callApi(handler, {
      path: "/api/accounts/address",
      method: "PATCH",
      token: signup.body.sessionToken,
      body: { address: "   " }
    });
    assert.equal(invalidAddress.statusCode, 400);

    const unauthorized = await callApi(handler, {
      path: "/api/accounts/address",
      method: "PATCH",
      body: { address: "456 New Street" }
    });
    assert.equal(unauthorized.statusCode, 401);
  });
});

test("accountsApi.js saves and removes only authenticated demo card summaries", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const signup = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    const cardDetails = {
      brand: "Visa",
      last4: "4242",
      expirationMonth: 12,
      expirationYear: new Date().getFullYear() + 3
    };
    const added = await callApi(handler, {
      path: "/api/accounts/cards",
      method: "POST",
      token: signup.body.sessionToken,
      body: cardDetails
    });

    assert.equal(added.statusCode, 201);
    assert.equal(added.body.user.cards.length, 1);
    assert.deepEqual(added.body.user.cards[0], {
      id: added.body.user.cards[0].id,
      ...cardDetails
    });
    assert.ok(added.body.user.cards[0].id);

    const savedDatabase = JSON.parse(await readFile(dataFile, "utf8"));
    assert.deepEqual(savedDatabase.users[0].paymentMethods, [{
      id: added.body.user.cards[0].id,
      ...cardDetails
    }]);

    const duplicate = await callApi(handler, {
      path: "/api/accounts/cards",
      method: "POST",
      token: signup.body.sessionToken,
      body: cardDetails
    });
    assert.equal(duplicate.statusCode, 409);

    const sensitiveDetails = await callApi(handler, {
      path: "/api/accounts/cards",
      method: "POST",
      token: signup.body.sessionToken,
      body: { ...cardDetails, cardNumber: "4111111111111111", cvv: "123" }
    });
    assert.equal(sensitiveDetails.statusCode, 400);

    const removed = await callApi(handler, {
      path: "/api/accounts/cards",
      method: "DELETE",
      token: signup.body.sessionToken,
      body: { id: added.body.user.cards[0].id }
    });
    assert.equal(removed.statusCode, 200);
    assert.deepEqual(removed.body.user.cards, []);
    assert.deepEqual(JSON.parse(await readFile(dataFile, "utf8")).users[0].paymentMethods, []);

    const unauthorized = await callApi(handler, {
      path: "/api/accounts/cards",
      method: "POST",
      body: cardDetails
    });
    assert.equal(unauthorized.statusCode, 401);
  });
});

test("accountsApi.js changes passwords only after verification and revokes other sessions", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const signup = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    const otherSession = await callApi(handler, {
      path: "/api/accounts/signin",
      method: "POST",
      body: { email: accountDetails.email, password: accountDetails.password }
    });
    const incorrectCurrentPassword = await callApi(handler, {
      path: "/api/accounts/password",
      method: "POST",
      token: signup.body.sessionToken,
      body: { currentPassword: "wrong-password", newPassword: "new-example-password" }
    });
    assert.equal(incorrectCurrentPassword.statusCode, 403);

    const changed = await callApi(handler, {
      path: "/api/accounts/password",
      method: "POST",
      token: signup.body.sessionToken,
      body: { currentPassword: accountDetails.password, newPassword: "new-example-password" }
    });
    assert.equal(changed.statusCode, 200);
    assert.equal(changed.body.passwordChanged, true);

    const currentSession = await callApi(handler, {
      path: "/api/accounts/me",
      token: signup.body.sessionToken
    });
    assert.equal(currentSession.statusCode, 200);
    const revokedSession = await callApi(handler, {
      path: "/api/accounts/me",
      token: otherSession.body.sessionToken
    });
    assert.equal(revokedSession.statusCode, 401);

    const oldPassword = await callApi(handler, {
      path: "/api/accounts/signin",
      method: "POST",
      body: { email: accountDetails.email, password: accountDetails.password }
    });
    assert.equal(oldPassword.statusCode, 401);
    const newPassword = await callApi(handler, {
      path: "/api/accounts/signin",
      method: "POST",
      body: { email: accountDetails.email, password: "new-example-password" }
    });
    assert.equal(newPassword.statusCode, 200);

    const savedDatabase = JSON.parse(await readFile(dataFile, "utf8"));
    assert.notEqual(savedDatabase.users[0].passwordHash, "new-example-password");
    assert.equal((await readFile(dataFile, "utf8")).includes("new-example-password"), false);
  });
});

test("accountsApi.js serializes concurrent sign-ups and stays disabled outside the emulator", async () => {
  await withApi(async ({ handler, dataFile }) => {
    const results = await Promise.all([
      callApi(handler, { path: "/api/accounts/signup", method: "POST", body: accountDetails }),
      callApi(handler, { path: "/api/accounts/signup", method: "POST", body: accountDetails })
    ]);
    assert.deepEqual(results.map(result => result.statusCode).sort(), [201, 409]);
    assert.equal(JSON.parse(await readFile(dataFile, "utf8")).users.length, 1);
  });

  const directory = await mkdtemp(path.join(os.tmpdir(), "google-cert-shop-accounts-disabled-"));
  const dataFile = path.join(directory, "private", "users.json");
  try {
    const handler = createAccountsApiHandler({ dataFile, enabled: false });
    const response = await callApi(handler, {
      path: "/api/accounts/signup",
      method: "POST",
      body: accountDetails
    });
    assert.equal(response.statusCode, 503);
    await assert.rejects(readFile(dataFile), { code: "ENOENT" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
