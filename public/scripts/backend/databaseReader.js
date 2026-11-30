// Loads and validates products from the database API.
export default class databaseReader {
  // Fetch, validate, and return products in alphabetical order.
  async loadProducts() {
    let data;
    try {
      const response = await fetch("/api/products", {
        headers: { Accept: "application/json" }
      });
      if (response.ok) {
        data = await response.json();
      }
    } catch (error) {
      console.warn("Product API unavailable, loading local product data:", error);
    }

    if (!data) {
      const fallbackResponse = await fetch("/data/products.json", {
        headers: { Accept: "application/json" }
      });
      if (!fallbackResponse.ok) {
        throw new Error(`Product API and local product data request failed: ${fallbackResponse.status} ${fallbackResponse.statusText}`);
      }
      data = await fallbackResponse.json();
    }
    if (!data || !Array.isArray(data.products) || data.products.length === 0
      || !data.products.every(product => this.isValidProduct(product))
      || new Set(data.products.map(product => product.id)).size !== data.products.length) {
      throw new Error("Product API must return products with unique IDs and valid categories, names, prices, and images.");
    }

    return [...data.products].sort((first, second) =>
      first.name.localeCompare(second.name, "en", { sensitivity: "base" })
    );
  }

  // Check product categories, names, prices, release status, and image metadata.
  isValidProduct(product) {
    return product !== null
      && typeof product === "object"
      && Number.isSafeInteger(product.id)
      && product.id > 0
      && ["shoes", "clothing"].includes(product.category)
      && typeof product.name === "string"
      && product.name.trim().length > 0
      && Number.isFinite(product.price)
      && product.price > 0
      && (product.sale === null || (Number.isFinite(product.sale) && product.sale >= 0 && product.sale < product.price))
      && typeof product.newRelease === "boolean"
      && typeof product.birthDate === "string"
      && /^\d{4}-\d{2}-\d{2}$/.test(product.birthDate)
      && typeof product.image === "string"
      && typeof product.imageAlt === "string";
  }
}
