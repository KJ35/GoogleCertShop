import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const Module = require("node:module");
const readerPath = fileURLToPath(new URL("../functions/databaseReader-pgres.js", import.meta.url));
const envNames = ["PGHOST", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD", "PGSSL"];

async function withReader(rows, run) {
  const previousEnv = Object.fromEntries(envNames.map(name => [name, process.env[name]]));
  for (const [name, value] of Object.entries({
    PGHOST: "localhost",
    PGPORT: "5432",
    PGDATABASE: "shop",
    PGUSER: "test",
    PGPASSWORD: "test",
    PGSSL: "false"
  })) process.env[name] = value;

  delete require.cache[readerPath];
  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === "pg") {
      return {
        Pool: class {
          constructor() {}
          async query() { return { rows }; }
        }
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };

  try {
    const reader = require(readerPath);
    return await run(reader);
  } finally {
    Module._load = originalLoad;
    for (const name of envNames) {
      if (previousEnv[name] === undefined) delete process.env[name];
      else process.env[name] = previousEnv[name];
    }
  }
}

function row(id, name) {
  return {
    id,
    category: "shoes",
    name,
    price: "100",
    sale: null,
    birthDate: "2020-01-01",
    image: "shoe.png",
    imageAlt: "Shoe"
  };
}

function dateDaysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

test("databaseReader-pgres.js validates rows, calculates new status, and sorts by name", async () => {
  const results = await withReader([
    { ...row(1, "Zulu"), birthDate: dateDaysAgo(1) },
    row(2, "alpha")
  ], reader => reader.getProductsFromDatabase());
  assert.deepEqual(results.map(product => product.name), ["alpha", "Zulu"]);
  assert.equal(results[1].newRelease, true);
  assert.equal(results[0].newRelease, false);
});

test("databaseReader-pgres.js rejects invalid product rows and duplicate IDs", async () => {
  await assert.rejects(withReader(
    [{ ...row(1, "Bad"), price: "-1" }],
    reader => reader.getProductsFromDatabase()
  ), /Invalid product data/);
  await assert.rejects(withReader(
    [row(1, "One"), row(1, "Two")],
    reader => reader.getProductsFromDatabase()
  ), /duplicate product ID/);
});
