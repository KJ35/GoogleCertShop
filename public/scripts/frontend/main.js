// Import the controllers for the home and shoes pages.
import HomePage from "./pages/home-page.js";
import ShoesPage from "./pages/shoes-page.js";
import SearchPage from "./pages/search-page.js";
import NewArrivalsPage from "./pages/new-arrivals-page.js";
import CategoryPage from "./pages/category-page.js";
import ProductDetailPage from "./pages/product-detail-page.js";
import CartPage from "./pages/cart-page.js";
import CheckoutFormPage from "./pages/checkout-form-page.js";
import OrderConfirmationPage from "./pages/order-confirmation-page.js";
import Cart from "./data/cart.js";
import { setCategoryAttributes } from "./utils/category-page-attributes.js";

// Each controller checks for its page markup before attaching event handlers.
setCategoryAttributes();
HomePage.initialize();
ShoesPage.initialize();
SearchPage.initialize();
NewArrivalsPage.initialize();
CategoryPage.initialize();
ProductDetailPage.initialize();
CartPage.initialize();
CheckoutFormPage.initialize();
OrderConfirmationPage.initialize();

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

