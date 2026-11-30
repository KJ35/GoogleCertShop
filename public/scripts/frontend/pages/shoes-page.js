// Loads shoe data, renders product cards, and filters the catalog by product name.
import PageController from "./page-controller.js";
import ProductCatalog from "../components/product-catalog.js";
import databaseReader from "../../backend/databaseReader.js";

export default class ShoesPage extends PageController {
  // Store page elements, initialize product state, and register search handlers.
  constructor() {
    super();
    this.searchForm = this.getRequiredElement("#shoe-search-form");
    this.searchInput = this.getRequiredElement("#shoe-search");
    this.searchButton = this.getRequiredElement('button[type="submit"]', this.searchForm);
    this.searchStatus = this.getRequiredElement("#search-status");
    this.emptyMessage = this.getRequiredElement("#search-empty");
    this.productList = this.getRequiredElement("#shoe-products");
    this.catalog = new ProductCatalog();
    this.databaseReader = new databaseReader();
    this.products = [];
  }

  static get pageSelector() {
    return "#shoe-search-form";
  }

  // Register search handlers and start loading product data.
  initializePage() {
    // Prevent page reloads on submission and filter as the search query changes.
    this.searchForm.addEventListener("submit", event => {
      event.preventDefault();
      this.filterProducts();
    });
    this.searchInput.addEventListener("input", () => this.filterProducts());

    // Handle rejected product requests with the page's error message.
    this.loadProducts().catch(error => this.showLoadError(error));
  }

  // Request the product JSON, validate its contents, then render and enable search.
  async loadProducts() {
    // Keep clothing in the shared data file without displaying it in the shoes catalog.
    const products = await this.databaseReader.loadProducts();
    this.products = products.filter(product => product.category === "shoes");
    this.catalog.renderProducts(this.products, this.productList);
    this.searchInput.disabled = false;
    this.searchButton.disabled = false;
    this.filterProducts();
  }

  // Match the trimmed search query against product names without regard to case.
  filterProducts() {
    const query = this.searchInput.value.trim().toLowerCase();
    let matchingProducts = 0;

    // Hide cards that do not match and count the remaining visible products.
    this.productList.querySelectorAll(".product-card").forEach(card => {
      const matches = card.dataset.search.includes(query);

      card.hidden = !matches;
      if (matches) {
        matchingProducts += 1;
      }
    });

    // Update the result message and show the empty state when there are no matches.
    this.searchStatus.textContent = query
      ? `${matchingProducts} ${matchingProducts === 1 ? "result" : "results"} for "${query}"`
      : "";
    this.emptyMessage.hidden = matchingProducts > 0;
  }

  // Log the request or validation error and display a message in the catalog.
  showLoadError(error) {
    console.error("Unable to load shoe products:", error);
    this.searchStatus.textContent = "Products could not be loaded. Please try again later.";
  }
}
