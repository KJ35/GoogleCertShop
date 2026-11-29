const fs = require("node:fs/promises");
const path = require("node:path");
const { Client } = require("pg");

const productsPath = path.join(__dirname, "..", "..", "data", "products.json");
const maxInteger = 2147483647;

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === value;
}

function validateProducts(products) {
  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("Product JSON must contain a non-empty products array.");
  }

  const ids = new Set();
  for (const product of products) {
    if (product === null
      || typeof product !== "object"
      || !Number.isSafeInteger(product.id)
      || product.id < 1
      || product.id > maxInteger
      || ids.has(product.id)
      || typeof product.name !== "string"
      || product.name.trim().length === 0
      || !Number.isFinite(product.price)
      || product.price <= 0
      || (product.sale !== null
        && (!Number.isSafeInteger(product.sale) || product.sale < 0 || product.sale > maxInteger))
      || !isValidDate(product.birthDate)) {
      throw new Error("Every product must have a unique integer ID, a name, valid prices, and a YYYY-MM-DD birthDate.");
    }

    ids.add(product.id);
  }
}

async function addProductsFromJson() {
  const data = JSON.parse(await fs.readFile(productsPath, "utf8"));
  validateProducts(data && data.products);
  const products = data.products;

  const values = products.flatMap(product => [
    product.id,
    product.name,
    product.price,
    product.sale,
    product.birthDate
  ]);
  const placeholders = products.map((_, productIndex) => {
    const firstParameter = productIndex * 5;
    return `($${firstParameter + 1}, $${firstParameter + 2}, $${firstParameter + 3}, $${firstParameter + 4}, $${firstParameter + 5})`;
  }).join(", ");

  const client = new Client();
  await client.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO public."Products"
        ("product-id", "product-name", "product-price", "product-sale", "product-birth")
       OVERRIDING SYSTEM VALUE
       VALUES ${placeholders}
       ON CONFLICT ("product-id") DO UPDATE SET
         "product-name" = EXCLUDED."product-name",
         "product-price" = EXCLUDED."product-price",
         "product-sale" = EXCLUDED."product-sale",
         "product-birth" = EXCLUDED."product-birth"`,
      values
    );
    await client.query(`
      SELECT setval(
        pg_get_serial_sequence('public."Products"', 'product-id'),
        COALESCE(MAX("product-id"), 1),
        COUNT(*) > 0
      )
      FROM public."Products"
    `);
    await client.query("COMMIT");
    return products.length;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Could not roll back the product import:", rollbackError);
    }
    throw error;
  } finally {
    await client.end();
  }
}

module.exports = { addProductsFromJson };

if (require.main === module) {
  addProductsFromJson()
    .then(count => console.log(`Imported ${count} products.`))
    .catch(error => {
      console.error("Product import failed:", error);
      process.exitCode = 1;
    });
}
