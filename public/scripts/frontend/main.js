// Import the controllers for the home and shoes pages.
import HomePage from "./pages/home-page.js";
import ShoesPage from "./pages/shoes-page.js";
import AccountPage from "./pages/account-page.js";
import SearchPage from "./pages/search-page.js";
import NewArrivalsPage from "./pages/new-arrivals-page.js";
import CategoryPage from "./pages/category-page.js";
import ProductDetailPage from "./pages/product-detail-page.js";
import CartPage from "./pages/cart-page.js";
import CheckoutChoicePage from "./pages/checkout-choice-page.js";
import CheckoutFormPage from "./pages/checkout-form-page.js";
import OrderConfirmationPage from "./pages/order-confirmation-page.js";
import Cart from "./data/cart.js";
import { createAccount, signInToAccount } from "./data/account-profile.js";
import {
  activateAccountCart,
  flushAccountCartChanges,
  initializeAccountCart,
  installAccountCartSync
} from "./data/account-cart-sync.js";
import { setCategoryAttributes } from "./utils/category-page-attributes.js";
import { initializePasswordToggles } from "./utils/password-toggle.js";

installAccountCartSync();

// Each controller checks for its page markup before attaching event handlers.
setCategoryAttributes();
HomePage.initialize();
ShoesPage.initialize();
AccountPage.initialize();
SearchPage.initialize();
NewArrivalsPage.initialize();
CategoryPage.initialize();
ProductDetailPage.initialize();
CartPage.initialize();
CheckoutChoicePage.initialize();
CheckoutFormPage.initialize();
OrderConfirmationPage.initialize();

initializeAccountCart().catch(error => {
  console.error("Unable to initialize the account cart:", error);
  const status = document.querySelector("#cart-status, #checkout-status");
  if (status) {
    status.textContent = "Your account cart could not be loaded. The browser cart is unchanged.";
    status.hidden = false;
  }
});

const headerCart = new Cart();
const updateCartCount = cartCount => {
  document.querySelectorAll("#cart-count").forEach(count => {
    count.textContent = String(cartCount);
    count.classList.toggle("visible", cartCount > 0);
  });
};
updateCartCount(headerCart.getCount());
window.addEventListener("cartchange", event => updateCartCount(event.detail.count));

document.querySelectorAll(".profile-button").forEach(profileButton => {
  profileButton.addEventListener("click", event => {
    event.preventDefault();
    window.location.assign("../html/account.html");
  });
});
initializePasswordToggles();

const signUpForm = document.querySelector("#sign-up-form");
if (signUpForm) {
  signUpForm.addEventListener("submit", async event => {
    event.preventDefault();
    const status = document.querySelector("#sign-up-status");
    try {
      const formData = new FormData(signUpForm);
      const password = formData.get("password");
      if (password !== formData.get("confirmPassword")) {
        throw new Error("Passwords do not match.");
      }

      await flushAccountCartChanges();
      const user = await createAccount({
        firstName: formData.get("firstName"),
        lastName: formData.get("lastName"),
        email: formData.get("email"),
        address: formData.get("address"),
        password
      });
      await activateAccountCart(user);
      window.location.assign("../html/account.html");
    } catch (error) {
      console.error("Unable to create the account:", error);
      status.textContent = error instanceof Error
        ? error.message
        : "Your account could not be created. Please try again.";
      status.hidden = false;
    }
  });
}

const signInForm = document.querySelector("#sign-in-form");
if (signInForm) {
  signInForm.addEventListener("submit", async event => {
    event.preventDefault();
    const status = document.querySelector("#sign-in-status");
    try {
      const formData = new FormData(signInForm);
      await flushAccountCartChanges();
      const user = await signInToAccount(formData.get("email"), formData.get("password"));
      await activateAccountCart(user);
      window.location.assign("../html/account.html");
    } catch (error) {
      console.error("Unable to sign in:", error);
      status.textContent = error instanceof Error
        ? error.message
        : "Sign-in failed. Please try again.";
      status.hidden = false;
    }
  });
}

