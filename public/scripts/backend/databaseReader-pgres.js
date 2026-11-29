const { Client } = require("pg");

async function getProductsFromDatabase() {
  const client = new Client();
  await client.connect();

  try {
    const result = await client.query('SELECT * FROM public."Products" ORDER BY "product-id"');
    return result.rows;
  } finally {
    await client.end();
  }
}

module.exports = { getProductsFromDatabase };

if (require.main === module) {
  getProductsFromDatabase()
    .then(products => console.log(products))
    .catch(error => {
      console.error("Could not read products from PostgreSQL:", error);
      process.exitCode = 1;
    });
}
