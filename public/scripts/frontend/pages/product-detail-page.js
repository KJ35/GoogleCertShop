import PageController from "./page-controller.js";
import databaseReader from "../../backend/databaseReader.js";
import { isNewRelease } from "../utils/release-status.js";
import Cart from "../data/cart.js";

export default class ProductDetailPage extends PageController {
  constructor() {
    super();
    this.status = this.getRequiredElement("#product-detail-status");
    this.detail = this.getRequiredElement("#product-detail");
    this.quantityInput = this.getRequiredElement("#product-quantity");
    this.addButton = this.getRequiredElement("#add-to-cart");
    this.addConfirmation = this.getRequiredElement("#add-to-cart-confirmation");
    this.confirmationTimeout = null;
    this.confirmationHideTimeout = null;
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
      this.addButton.addEventListener("click", () => {
        const quantity = Number(this.quantityInput.value);
        if (!this.quantityInput.reportValidity() || !Number.isSafeInteger(quantity) || quantity < 1) {
          return;
        }

        const cart = new Cart();
        cart.add({
          ...product,
          price: product.sale ?? product.price
        }, quantity);
        this.showAddConfirmation(product.name, quantity);
      });
    } catch (error) {
      console.error("Unable to load product:", error);
      this.status.textContent = "Product could not be loaded.";
    }
  }

  showAddConfirmation(productName, quantity) {
    const addedItem = quantity === 1 ? productName : `${quantity} × ${productName}`;
    this.addConfirmation.textContent = `${addedItem} added to your cart.`;
    this.addConfirmation.hidden = false;
    this.addConfirmation.classList.remove("show");
    requestAnimationFrame(() => this.addConfirmation.classList.add("show"));

    if (this.confirmationTimeout) {
      window.clearTimeout(this.confirmationTimeout);
    }
    if (this.confirmationHideTimeout) {
      window.clearTimeout(this.confirmationHideTimeout);
    }
    this.confirmationTimeout = window.setTimeout(() => {
      this.addConfirmation.classList.remove("show");
      this.confirmationHideTimeout = window.setTimeout(() => {
        this.addConfirmation.hidden = true;
      }, 250);
    }, 2600);
  }
}
