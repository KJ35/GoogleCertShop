import PageController from "./page-controller.js";
import { loadCurrentAccountProfile } from "../data/account-profile.js";

export default class CheckoutChoicePage extends PageController {
  constructor() {
    super();
    this.container = this.getRequiredElement("#checkout-choice");
    this.status = this.getRequiredElement("#checkout-choice-status");
    this.options = this.getRequiredElement("#checkout-options");
  }

  static get pageSelector() {
    return "#checkout-choice";
  }

  initializePage() {
    this.resolveCheckout().catch(error => {
      console.error("Unable to check the signed-in account:", error);
      this.status.textContent = "We couldn't verify your account. Continue as a guest or sign in.";
      this.options.hidden = false;
      this.container.setAttribute("aria-busy", "false");
    });
  }

  async resolveCheckout() {
    const profile = await loadCurrentAccountProfile();
    if (profile) {
      window.location.assign("../html/checkout-form.html");
      return;
    }

    this.status.textContent = "No active sign-in was found for this site. Sign in here to use saved details, or continue as a guest.";
    this.status.hidden = false;
    this.options.hidden = false;
    this.container.setAttribute("aria-busy", "false");
  }
}
