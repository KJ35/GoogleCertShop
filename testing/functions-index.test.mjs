import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const Module = require("node:module");
const indexPath = fileURLToPath(new URL("../functions/index.js", import.meta.url));

function loadProductsHandler(loadProducts) {
  delete require.cache[indexPath];
  const handlers = [];
  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === "firebase-functions") return { logger: { error() {} } };
    if (request === "firebase-functions/v2/https") {
      return { onRequest: (options, callback) => { handlers.push(callback); return callback; } };
    }
    if (request === "./databaseReader-pgres") return { getProductsFromDatabase: loadProducts };
    return originalLoad.call(this, request, parent, isMain);
  };
  try {
    require(indexPath);
  } finally {
    Module._load = originalLoad;
  }
  return handlers[0];
}

function responseStub() {
  return {
    statusCode: null,
    headers: {},
    body: null,
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

test("functions/index.js returns products for GET requests", async () => {
  const handler = loadProductsHandler(async () => [{ id: 1 }]);
  const response = responseStub();
  await handler({ method: "GET" }, response);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, { products: [{ id: 1 }] });
  assert.match(response.headers["Cache-Control"], /max-age=30/);
});

test("functions/index.js rejects non-GET requests and reports database errors", async () => {
  const handler = loadProductsHandler(async () => { throw new Error("database down"); });
  const methodResponse = responseStub();
  await handler({ method: "POST" }, methodResponse);
  assert.equal(methodResponse.statusCode, 405);
  assert.equal(methodResponse.headers.Allow, "GET");

  const errorResponse = responseStub();
  await handler({ method: "GET" }, errorResponse);
  assert.equal(errorResponse.statusCode, 500);
  assert.deepEqual(errorResponse.body, { error: "Could not load products from the database." });
});
