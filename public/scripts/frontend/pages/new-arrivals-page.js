// Displays only products marked as new releases in the catalog.
import PageController from "./page-controller.js";
import ProductCatalog from "../components/product-catalog.js";
import databaseReader from "../../backend/databaseReader.js";
import { isNewRelease } from "../utils/release-status.js";

export default class NewArrivalsPage extends PageController {
  constructor() {
    super();
    this.productList = this.getRequiredElement("#new-arrivals-products");
    this.status = this.getRequiredElement("#new-arrivals-status");
    this.catalog = new ProductCatalog();
    this.databaseReader = new databaseReader();
  }

  static get pageSelector() {
    return "#new-arrivals-page";
  }

  // Load the catalog and render products marked as new releases.
  initializePage() {
    this.loadProducts().catch(error => this.showLoadError(error));
  }

  async loadProducts() {
    const products = await this.databaseReader.loadProducts();
    const newArrivals = products.filter(product => isNewRelease(product));

    this.catalog.renderProducts(newArrivals, this.productList);
    this.status.textContent = newArrivals.length === 0
      ? "No new arrivals are available right now."
      : "";
  }

  showLoadError(error) {
    console.error("Unable to load new arrivals:", error);
    this.status.textContent = "New arrivals could not be loaded. Please try again later.";
  }
}
