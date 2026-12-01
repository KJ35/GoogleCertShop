const { logger } = require("firebase-functions");
const { onRequest } = require("firebase-functions/v2/https");
const { getProductsFromDatabase } = require("./databaseReader-pgres");
const { createAccountsApiHandler } = require("./accountsApi");

exports.productsApi = onRequest({
  region: "us-central1",
  maxInstances: 5,
  secrets: ["PGHOST", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD", "PGSSL"]
}, async (request, response) => {
  if (request.method !== "GET") {
    response.set("Allow", "GET").status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const products = await getProductsFromDatabase();
    response.set("Cache-Control", "public, max-age=30").status(200).json({ products });
  } catch (error) {
    logger.error("Could not load products from PostgreSQL.", error);
    response.status(500).json({ error: "Could not load products from the database." });
  }
});

exports.accountsApi = onRequest({
  region: "us-central1",
  maxInstances: 1,
  concurrency: 1
}, createAccountsApiHandler({ logger }));
