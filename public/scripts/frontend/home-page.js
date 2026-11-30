// Handles home page navigation.
import PageController from "./page-controller.js";

export default class HomePage extends PageController {
  // Store the page elements required for navigation.
  constructor() {
    super();
    this.shoesLink = this.getRequiredElement("#shoes-link");
  }

  static get pageSelector() {
    return "#shoes-link";
  }

  // Register the home page event handlers.
  initializePage() {
    // Connect the Shoes link to its catalog page.
    this.shoesLink.addEventListener("click", event => {
      event.preventDefault();
      this.goToShoesPage();
    });
  }

  // Navigate to the URL specified by the Shoes category link.
  goToShoesPage() {
    window.location.assign(this.shoesLink.href);
  }
}
