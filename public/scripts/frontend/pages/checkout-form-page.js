import PageController from "./page-controller.js";
import Cart from "../data/cart.js";
import {
  flushAccountCartChanges,
  initializeAccountCart
} from "../data/account-cart-sync.js";
import { loadCurrentAccountProfile } from "../data/account-profile.js";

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
    this.populateSavedDetails().catch(error => {
      console.error("Unable to load saved checkout details:", error);
      this.showStatus("Saved account details could not be loaded. Enter them manually.");
    });
  }

  async populateSavedDetails() {
    const profile = await loadCurrentAccountProfile();
    if (!profile) {
      this.showStatus("No account is signed in on this site. Sign in here to autofill saved details, or enter them manually.");
      return;
    }

    const fields = [
      ["#checkout-first-name", profile.firstName],
      ["#checkout-last-name", profile.lastName],
      ["#checkout-email", profile.email],
      ["#checkout-address", profile.address]
    ];

    fields.forEach(([selector, value]) => {
      const field = this.getRequiredElement(selector, this.form);
      if (!field.value.trim()) {
        field.value = value;
      }
    });
    this.showStatus("Saved account details are filled in. Review them before continuing.");
  }

  async submitOrder(event) {
    event.preventDefault();
    try {
      await initializeAccountCart();
    } catch (error) {
      console.error("Unable to load the account cart before checkout:", error);
      this.showStatus("Your saved cart could not be loaded. Please try again.");
      return;
    }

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
    try {
      await flushAccountCartChanges();
    } catch (error) {
      console.error("Unable to clear the saved account cart after checkout:", error);
      this.cart.replaceItems(items);
      try {
        window.sessionStorage.removeItem("kjs-shop-order-confirmation");
      } catch (storageError) {
        console.error("Unable to remove the pending order summary:", storageError);
      }
      this.showStatus("Your saved cart could not be updated. Your items were restored; please try again.");
      return;
    }

    window.location.assign("../html/order-confirmation.html");
  }

  showStatus(message) {
    this.status.textContent = message;
    this.status.hidden = false;
  }
}
