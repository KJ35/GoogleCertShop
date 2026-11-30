import PageController from "./page-controller.js";
import databaseReader from "../backend/databaseReader.js";
import { isNewRelease } from "./release-status.js";

export default class ProductDetailPage extends PageController {
  constructor() {
    super();
    this.status = this.getRequiredElement("#product-detail-status");
    this.detail = this.getRequiredElement("#product-detail");
  }

  static get pageSelector() {
    return "#product-detail";
  }

  initializePage() {
    this.loadProduct();
  }

  async loadProduct() {
    try {
      const id = Number(new URLSearchParams(window.location.search).get("id"));
      const reader = new databaseReader();
      const products = await reader.loadProducts();
      const product = products.find(item => item.id === id);
      if (!product) throw new Error("Product not found");

      const price = product.sale ?? product.price;
      const image = document.querySelector("#product-detail-image");
      image.src = new URL(`../${product.image}`, document.baseURI).href;
      image.alt = product.imageAlt;
      document.querySelector("#product-detail-name").textContent = product.name;
      document.querySelector("#product-detail-description").textContent =
        isNewRelease(product)
          ? "New Release"
          : product.category === "shoes" ? "Limited addition colorway" : "Original KJ's Shop collection";
      document.querySelector("#product-detail-price").textContent =
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price);

      const original = document.querySelector("#product-detail-original");
      original.hidden = product.sale === null;
      original.textContent = product.sale === null ? "" :
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(product.price);

      this.status.hidden = true;
      this.detail.hidden = false;
      document.querySelector("#product-back").addEventListener("click", () => history.back());
      document.querySelector("#add-to-cart").addEventListener("click", () => {
        window.location.assign("../html/cart.html");
      });
    } catch (error) {
      console.error("Unable to load product:", error);
      this.status.textContent = "Product could not be loaded.";
    }
  }
}
