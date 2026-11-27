// Handles home page scrolling and navigation to the shoes page.
import PageController from "./page-controller.js";

export default class HomePage extends PageController {
  // Store the page elements required for scrolling and navigation.
  constructor() {
    super();
    this.shopNowButton = this.getRequiredElement("#shop-now");
    this.shopSection = this.getRequiredElement("#shop");
    this.shoesLink = this.getRequiredElement("#shoes-link");
  }

  static get pageSelector() {
    return "#shop-now";
  }

  // Register the home page event handlers.
  initializePage() {
    // Connect the Shop Now button and Shoes link to their corresponding actions.
    this.shopNowButton.addEventListener("click", () => this.scrollToShop());
    this.shoesLink.addEventListener("click", event => {
      event.preventDefault();
      this.goToShoesPage();
    });
  }

  // Smoothly scroll from the hero area to the category section.
  scrollToShop() {
    this.shopSection.scrollIntoView({ behavior: "smooth" });
  }

  // Navigate to the URL specified by the Shoes category link.
  goToShoesPage() {
    window.location.assign(this.shoesLink.href);
  }
}
