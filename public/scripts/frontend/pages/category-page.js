import PageController from "./page-controller.js";
import ProductCatalog from "../components/product-catalog.js";
import databaseReader from "../../backend/databaseReader.js";
import { isNewRelease } from "../utils/release-status.js";

export default class CategoryPage extends PageController {
  constructor() {
    super();
    this.status = this.getRequiredElement("[data-category-status]");
    this.container = this.getRequiredElement("[data-category-products]");
    this.category = this.container.dataset.category;
    this.featuresOnly = this.category === "features";
    this.catalog = new ProductCatalog();
  }

  static get pageSelector() {
    return "[data-category-products]";
  }

  initializePage() {
    this.loadProducts();
  }

  async loadProducts() {
    try {
      const reader = new databaseReader();
      const products = await reader.loadProducts();
      let matching = this.category === "all"
        ? products
        : products.filter(product => product.category === this.category);

      if (this.featuresOnly) {
        matching = products.filter(product =>
          product.category === "shoes" && (isNewRelease(product) || product.sale !== null)
        );
      }
      if (this.category === "sales") {
        matching = products.filter(product => product.sale !== null);
      }

      this.catalog.renderProducts(matching, this.container);
      this.status.textContent = "";
    } catch (error) {
      console.error("Unable to load category products:", error);
      this.status.textContent = "Products could not be loaded. Please try again later.";
    }
  }
}
