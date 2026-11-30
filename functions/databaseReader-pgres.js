const { Pool } = require("pg");
const path = require("node:path");

// Cache the pool so requests can reuse its database connections.
const dayMilliseconds = 24 * 60 * 60 * 1000;
let pool;

// Create the connection pool on first use after validating its configuration.
function getPool() {
  if (pool) {
    return pool;
  }

  // PostgreSQL credentials grant database access, so keep them out of source
  // and browser code. Local runs read the ignored .secret.local file; deployed
  // Functions receive the bound Secret Manager values through process.env.
  const requiredSettings = ["PGHOST", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD", "PGSSL"];
  const missingSettings = requiredSettings.filter(setting =>
    typeof process.env[setting] !== "string" || process.env[setting].length === 0
  );
  if (missingSettings.length > 0) {
    throw new Error(
      `Missing PostgreSQL settings: ${missingSettings.join(", ")}. ` +
      "Copy functions/.secret.local.example to functions/.secret.local and fill it in, " +
      "or set the values in the runtime environment."
    );
  }

  const port = Number(process.env.PGPORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PGPORT must be an integer between 1 and 65535.");
  }
  if (!["true", "false"].includes(process.env.PGSSL)) {
    throw new Error("PGSSL must be set to true or false.");
  }

  pool = new Pool({
    host: process.env.PGHOST,
    port,
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : false,
    max: 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000
  });

  return pool;
}

// Accept only real calendar dates in the database's YYYY-MM-DD format.
function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === value;
}

// Mark products released today or within the previous 30 days as new.
function isWithinPastMonth(value, currentDate = new Date()) {
  const productDate = Date.parse(`${value}T00:00:00.000Z`);
  const today = Date.UTC(
    currentDate.getUTCFullYear(),
    currentDate.getUTCMonth(),
    currentDate.getUTCDate()
  );
  const oneMonthAgo = today - (30 * dayMilliseconds);

  return productDate >= oneMonthAgo && productDate <= today;
}

// Convert a PostgreSQL row into the validated shape expected by the website.
function createWebsiteProduct(row) {
  if (!row || typeof row !== "object") {
    throw new Error("PostgreSQL returned an invalid product row.");
  }

  const product = {
    id: row.id,
    category: row.category,
    name: row.name,
    price: Number(row.price),
    sale: row.sale === null ? null : Number(row.sale),
    birthDate: row.birthDate,
    newRelease: isWithinPastMonth(row.birthDate),
    image: row.image,
    imageAlt: row.imageAlt
  };

  // Validate database values at the boundary before returning them to the API.
  if (!Number.isSafeInteger(product.id) || product.id < 1
    || !["shoes", "clothing"].includes(product.category)
    || typeof product.name !== "string" || product.name.trim().length === 0
    || !Number.isFinite(product.price) || product.price <= 0
    || (product.sale !== null && (!Number.isSafeInteger(product.sale) || product.sale < 0 || product.sale >= product.price))
    || !isValidDate(product.birthDate)
    || typeof product.image !== "string" || product.image.trim().length === 0
    || typeof product.imageAlt !== "string" || product.imageAlt.trim().length === 0) {
    throw new Error(`Invalid product data returned from PostgreSQL for product ID ${product.id}.`);
  }

  return product;
}

// Read products, reject duplicate IDs, and return them sorted by name.
async function getProductsFromDatabase() {
  const result = await getPool().query(`
    SELECT
      "product-id" AS id,
      "product-category" AS category,
      "product-name" AS name,
      "product-price" AS price,
      "product-sale" AS sale,
      TO_CHAR("product-birth", 'YYYY-MM-DD') AS "birthDate",
      "product-image" AS image,
      "product-image-alt" AS "imageAlt"
    FROM public."Products"
    ORDER BY "product-id"
  `);

  // Detect duplicate IDs even if the database query unexpectedly returns them.
  const ids = new Set();
  const products = result.rows.map(row => {
    const product = createWebsiteProduct(row);
    if (ids.has(product.id)) {
      throw new Error(`PostgreSQL returned duplicate product ID ${product.id}.`);
    }
    ids.add(product.id);
    return product;
  });

  return products.sort((first, second) =>
    first.name.localeCompare(second.name, "en", { sensitivity: "base" })
  );
}

if (require.main === module) {
  // Load local credentials only for direct CLI runs. Firebase supplies deployed
  // credentials through the runtime environment instead.
  try {
    process.loadEnvFile(path.join(__dirname, ".secret.local"));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Could not load functions/.secret.local:", error.message);
      process.exitCode = 1;
    }
  }

  // Run the reader directly for local troubleshooting without starting Firebase.
  if (process.exitCode !== 1) {
    getProductsFromDatabase()
    .then(products => console.table(products))
    .catch(error => {
      console.error("Could not read products from PostgreSQL:", error.message);
      process.exitCode = 1;
    });
  }
}

module.exports = { getProductsFromDatabase };
