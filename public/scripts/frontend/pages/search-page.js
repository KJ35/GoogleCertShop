// Searches and displays matching products across all catalog categories.
import PageController from "./page-controller.js";
import ProductCatalog from "../components/product-catalog.js";
import databaseReader from "../../backend/databaseReader.js";

export default class SearchPage extends PageController {
  // Store page elements and initialize catalog state.
  constructor() {
    super();
    this.searchForm = this.getRequiredElement("#product-search-form");
    this.searchInput = this.getRequiredElement("#product-search");
    this.searchButton = this.getRequiredElement('button[type="submit"]', this.searchForm);
    this.searchStatus = this.getRequiredElement("#product-search-status");
    this.searchPrompt = this.getRequiredElement("#search-prompt");
    this.promptHeading = this.getRequiredElement("#search-prompt-heading");
    this.promptMessage = this.getRequiredElement("#search-prompt-message");
    this.productList = this.getRequiredElement("#search-results");
    this.catalog = new ProductCatalog();
    this.databaseReader = new databaseReader();
    this.products = [];
  }

  static get pageSelector() {
    return "#product-search-form";
  }

  // Register search handlers and load the product data.
  initializePage() {
    this.searchForm.addEventListener("submit", event => {
      event.preventDefault();
      this.filterProducts();
    });
    this.searchInput.addEventListener("input", () => this.filterProducts());

    this.loadProducts().catch(error => this.showLoadError(error));
  }

  // Load all products and enable search after the catalog is available.
  async loadProducts() {
    this.products = await this.databaseReader.loadProducts();
    this.searchInput.disabled = false;
    this.searchButton.disabled = false;
    this.filterProducts();
  }

  // Filter product names and update the prompt, status, and result cards.
  filterProducts() {
    const query = this.searchInput.value.trim().toLowerCase();
    const matches = query
      ? this.products.filter(product => product.name.toLowerCase().includes(query))
      : [];

    this.catalog.renderProducts(matches, this.productList);
    this.searchStatus.textContent = query
      ? `${matches.length} ${matches.length === 1 ? "result" : "results"} for "${this.searchInput.value.trim()}"`
      : "";

    if (!query) {
      this.promptHeading.textContent = "Start with a product name";
      this.promptMessage.textContent = "Search above to see matching products.";
      this.searchPrompt.hidden = false;
      return;
    }

    if (matches.length === 0) {
      this.promptHeading.textContent = "No matching products";
      this.promptMessage.textContent = "Try a different product name.";
      this.searchPrompt.hidden = false;
      return;
    }

    this.searchPrompt.hidden = true;
  }

  // Log product-loading errors and display a message in the prompt panel.
  showLoadError(error) {
    console.error("Unable to load products for search:", error);
    this.searchStatus.textContent = "";
    this.promptHeading.textContent = "Products could not be loaded";
    this.promptMessage.textContent = "Please try again later.";
    this.searchPrompt.hidden = false;
  }
}
