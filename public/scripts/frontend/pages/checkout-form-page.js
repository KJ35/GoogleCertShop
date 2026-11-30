import PageController from "./page-controller.js";
import Cart from "../data/cart.js";

export default class CheckoutFormPage extends PageController {
  constructor() {
    super();
    this.form = this.getRequiredElement("#checkout-form");
    this.status = this.getRequiredElement("#checkout-status");
    this.cart = new Cart();
  }

  static get pageSelector() {
    return "#checkout-form";
  }

  initializePage() {
    this.form.addEventListener("submit", event => this.submitOrder(event));
  }

  submitOrder(event) {
    event.preventDefault();
    const items = this.cart.getItems();
    if (items.length === 0) {
      this.showStatus("Your cart is empty. Add items before placing an order.");
      return;
    }

    const order = {
      items,
      subtotal: this.cart.getSubtotal(),
      tax: this.cart.getTax(),
      total: this.cart.getTotal()
    };

    try {
      window.sessionStorage.setItem("kjs-shop-order-confirmation", JSON.stringify(order));
    } catch (error) {
      console.error("Unable to save the order summary:", error);
      this.showStatus("Your order summary could not be saved. Please try again.");
      return;
    }

    this.cart.clear();
    window.location.assign("../html/order-confirmation.html");
  }

  showStatus(message) {
    this.status.textContent = message;
    this.status.hidden = false;
  }
}
