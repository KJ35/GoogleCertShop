// Import the controllers for the home and shoes pages.
import HomePage from "./home-page.js";
import ShoesPage from "./shoes-page.js";
import SearchPage from "./search-page.js";
import NewArrivalsPage from "./new-arrivals-page.js";
import CategoryPage from "./category-page.js";
import ProductDetailPage from "./product-detail-page.js";
import CartPage from "./cart-page.js";
import Cart from "./cart.js";
import { setCategoryAttributes } from "./category-page-attributes.js";

// Each controller checks for its page markup before attaching event handlers.
setCategoryAttributes();
HomePage.initialize();
ShoesPage.initialize();
SearchPage.initialize();
NewArrivalsPage.initialize();
CategoryPage.initialize();
ProductDetailPage.initialize();
CartPage.initialize();

const headerCart = new Cart();
const updateCartCount = cartCount => {
  document.querySelectorAll("#cart-count").forEach(count => {
    count.textContent = String(cartCount);
    count.classList.toggle("visible", cartCount > 0);
  });
};
updateCartCount(headerCart.getCount());
window.addEventListener("cartchange", event => updateCartCount(event.detail.count));

const signInForm = document.querySelector("#sign-in-form");
if (signInForm) {
  signInForm.addEventListener("submit", event => {
    event.preventDefault();
    window.location.assign("../html/checkout.html");
  });
}

const signUpForm = document.querySelector("#sign-up-form");
if (signUpForm) {
  signUpForm.addEventListener("submit", event => {
    event.preventDefault();
    window.location.assign("../html/checkout.html");
  });
}

const checkoutForm = document.querySelector("#checkout-form");
if (checkoutForm) {
  checkoutForm.addEventListener("submit", event => {
    event.preventDefault();
    window.location.assign("../html/order-confirmation.html");
  });
}
