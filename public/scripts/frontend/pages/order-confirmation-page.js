import PageController from "./page-controller.js";

export default class OrderConfirmationPage extends PageController {
  constructor() {
    super();
    this.heading = this.getRequiredElement("#confirmation-heading");
    this.status = this.getRequiredElement("#confirmation-status");
    this.details = this.getRequiredElement("#confirmation-details");
    this.items = this.getRequiredElement("#confirmation-items");
    this.subtotal = this.getRequiredElement("#confirmation-subtotal");
    this.tax = this.getRequiredElement("#confirmation-tax");
    this.total = this.getRequiredElement("#confirmation-total");
    this.priceFormatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    });
  }

  static get pageSelector() {
    return "#order-confirmation";
  }

  initializePage() {
    let order;
    try {
      const savedOrder = window.sessionStorage.getItem("kjs-shop-order-confirmation");
      if (!savedOrder) {
        this.showUnavailable("No order summary was found. Add items to your cart before checking out.");
        return;
      }
      order = JSON.parse(savedOrder);
    } catch (error) {
      console.error("Unable to read the order summary:", error);
      this.showUnavailable("The order summary could not be loaded.");
      return;
    }

    if (!this.isValidOrder(order)) {
      this.showUnavailable("The saved order summary is invalid.");
      return;
    }

    this.render(order);
  }

  isValidOrder(order) {
    return order !== null
      && typeof order === "object"
      && Array.isArray(order.items)
      && order.items.length > 0
      && order.items.every(item =>
        item && Number.isSafeInteger(item.id) && item.id > 0
        && typeof item.name === "string" && item.name.length > 0
        && Number.isFinite(item.price) && item.price >= 0
        && Number.isSafeInteger(item.quantity) && item.quantity > 0
      )
      && Number.isFinite(order.subtotal) && order.subtotal >= 0
      && Number.isFinite(order.tax) && order.tax >= 0
      && Number.isFinite(order.total) && order.total >= order.subtotal;
  }

  render(order) {
    const rows = order.items.map(item => {
      const row = document.createElement("div");
      row.className = "confirmation-item";

      const name = document.createElement("span");
      name.textContent = item.quantity === 1 ? item.name : `${item.quantity} × ${item.name}`;

      const price = document.createElement("strong");
      price.textContent = this.priceFormatter.format(item.price * item.quantity);
      row.append(name, price);
      return row;
    });

    this.items.replaceChildren(...rows);
    this.subtotal.textContent = this.priceFormatter.format(order.subtotal);
    this.tax.textContent = this.priceFormatter.format(order.tax);
    this.total.textContent = this.priceFormatter.format(order.total);
    this.details.hidden = false;
  }

  showUnavailable(message) {
    this.heading.textContent = "Order Summary Unavailable";
    this.status.textContent = message;
    this.status.hidden = false;
  }
}
