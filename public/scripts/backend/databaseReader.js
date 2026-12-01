// Loads and validates products from the database API.
export default class databaseReader {
  // Fetch, validate, and return products in alphabetical order.
  async loadProducts() {
    let apiError;
    try {
      const response = await fetch("../api/products", {
        headers: { Accept: "application/json" }
      });
      if (!response.ok) {
        throw new Error(`Product API request failed: ${response.status} ${response.statusText}`);
      }

      return this.validateAndSort(await response.json(), "Product API");
    } catch (error) {
      apiError = error;
      console.warn("Product API unavailable, loading local product data:", error);
    }

    try {
      const fallbackResponse = await fetch("../data/products.json", {
        headers: { Accept: "application/json" }
      });
      if (!fallbackResponse.ok) {
        throw new Error(`Local product data request failed: ${fallbackResponse.status} ${fallbackResponse.statusText}`);
      }
      return this.validateAndSort(await fallbackResponse.json(), "Local product data");
    } catch (fallbackError) {
      throw new Error(
        `Unable to load products from the API or local JSON fallback. ` +
        `API error: ${apiError.message}. JSON fallback error: ${fallbackError.message}.`,
        { cause: fallbackError }
      );
    }
  }

  validateAndSort(data, source) {
    if (!data || !Array.isArray(data.products) || data.products.length === 0
      || !data.products.every(product => this.isValidProduct(product))
      || new Set(data.products.map(product => product.id)).size !== data.products.length) {
      throw new Error(
        `${source} must return products with unique IDs and valid categories, names, prices, and images.`
      );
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
