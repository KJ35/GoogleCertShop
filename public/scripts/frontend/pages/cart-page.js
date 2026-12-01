import PageController from "./page-controller.js";
import Cart from "../data/cart.js";

export default class CartPage extends PageController {
  constructor() {
    super();
    this.cart = new Cart();
    this.status = this.getRequiredElement("#cart-status");
    this.container = this.getRequiredElement("#cart-items");
    this.emptyMessage = this.getRequiredElement("#cart-empty");
    this.subtotal = this.getRequiredElement("#cart-subtotal");
    this.tax = this.getRequiredElement("#cart-tax");
    this.total = this.getRequiredElement("#cart-total");
    this.checkoutLink = this.getRequiredElement("#cart-checkout");
  }

  static get pageSelector() {
    return "#cart-page";
  }

  initializePage() {
    window.addEventListener("cartchange", () => this.render());
    window.addEventListener("accountcartsyncerror", event => {
      this.status.textContent = event.detail.message;
      this.status.hidden = false;
    });
    window.addEventListener("accountcartsyncsuccess", () => {
      this.status.hidden = true;
    });
    this.checkoutLink.addEventListener("click", event => {
      if (this.cart.getCount() === 0) {
        event.preventDefault();
      }
    });
    this.render();
  }

  render() {
    const items = this.cart.getItems();
    const isEmpty = items.length === 0;
    this.emptyMessage.hidden = !isEmpty;
    this.checkoutLink.classList.toggle("disabled", isEmpty);
    this.checkoutLink.setAttribute("aria-disabled", String(isEmpty));
    this.container.replaceChildren();

    items.forEach(item => {
      const card = document.createElement("section");
      card.className = "cart-card";

      const image = document.createElement("img");
      image.src = new URL(`../${item.image}`, document.baseURI).href;
      image.alt = item.imageAlt;

      const name = document.createElement("h2");
      name.textContent = item.name;

      const controls = document.createElement("div");
      controls.className = "cart-item-controls";
      const quantityLabel = document.createElement("label");
      quantityLabel.textContent = "Quantity";
      const quantity = document.createElement("input");
      quantity.type = "number";
      quantity.min = "1";
      quantity.value = String(item.quantity);
      quantity.addEventListener("change", () => {
        this.cart.setQuantity(item.id, Number(quantity.value));
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "back-action";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        this.cart.remove(item.id);
      });

      quantityLabel.append(quantity);
      controls.append(quantityLabel, remove);

      const price = document.createElement("strong");
      price.textContent = this.format(item.price * item.quantity);

      card.append(image, name, controls, price);
      this.container.append(card);
    });

    this.subtotal.textContent = this.format(this.cart.getSubtotal());
    this.tax.textContent = this.format(this.cart.getTax());
    this.total.textContent = this.format(this.cart.getTotal());
    document.querySelectorAll("#cart-count").forEach(count => {
      const cartCount = this.cart.getCount();
      count.textContent = String(cartCount);
      count.classList.toggle("visible", cartCount > 0);
    });
  }

  format(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(value);
  }
}
