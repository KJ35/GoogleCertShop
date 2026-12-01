import PageController from "./page-controller.js";
import {
  changeAccountPassword,
  loadCurrentAccountProfile,
  removeDemoCard,
  saveDemoCard,
  signOutOfAccount,
  updateAccountAddress
} from "../data/account-profile.js";
import {
  flushAccountCartChanges,
  resetAccountCartAfterSignOut
} from "../data/account-cart-sync.js";

export default class AccountPage extends PageController {
  constructor() {
    super();
    this.status = this.getRequiredElement("#account-status");
    this.details = this.getRequiredElement("#account-details");
    this.emptyState = this.getRequiredElement("#account-empty");
    this.name = this.getRequiredElement("#account-name");
    this.email = this.getRequiredElement("#account-email");
    this.address = this.getRequiredElement("#account-address");
    this.addressForm = this.getRequiredElement("#account-address-form");
    this.addressInput = this.getRequiredElement("#account-address-input");
    this.addressStatus = this.getRequiredElement("#account-address-status");
    this.cardList = this.getRequiredElement("#account-cards");
    this.cardsEmpty = this.getRequiredElement("#account-cards-empty");
    this.cardForm = this.getRequiredElement("#account-card-form");
    this.cardBrand = this.getRequiredElement("#account-card-brand");
    this.cardLast4 = this.getRequiredElement("#account-card-last4");
    this.cardExpiration = this.getRequiredElement("#account-card-expiration");
    this.cardStatus = this.getRequiredElement("#account-card-status");
    this.passwordForm = this.getRequiredElement("#account-password-form");
    this.currentPassword = this.getRequiredElement("#current-password");
    this.newPassword = this.getRequiredElement("#new-password");
    this.confirmPassword = this.getRequiredElement("#confirm-new-password");
    this.passwordStatus = this.getRequiredElement("#account-password-status");
    this.signOutButton = this.getRequiredElement("#account-sign-out");
  }

  static get pageSelector() {
    return "#account-page";
  }

  initializePage() {
    this.signOutButton.addEventListener("click", () => this.signOut());
    this.addressForm.addEventListener("submit", event => {
      event.preventDefault();
      this.updateAddress();
    });
    this.cardForm.addEventListener("submit", event => {
      event.preventDefault();
      this.saveCard();
    });
    this.passwordForm.addEventListener("submit", event => {
      event.preventDefault();
      this.updatePassword();
    });
    this.loadProfile().catch(error => {
      console.error("Unable to load account information:", error);
      this.status.textContent = "Account information could not be loaded.";
    });
  }

  async loadProfile() {
    const profile = await loadCurrentAccountProfile();
    if (!profile) {
      this.status.textContent = "No user is currently signed in.";
      this.emptyState.hidden = false;
      return;
    }

    this.name.textContent = `${profile.firstName} ${profile.lastName}`;
    this.email.textContent = profile.email;
    this.address.textContent = profile.address;
    this.addressInput.value = profile.address;
    this.renderCards(profile.cards);
    this.details.hidden = false;
    this.status.hidden = true;
  }

  renderCards(cards) {
    this.cardList.replaceChildren();
    this.cardsEmpty.hidden = cards.length > 0;
    this.cardList.hidden = cards.length === 0;

    cards.forEach(card => {
      const item = document.createElement("li");
      const summary = document.createElement("span");
      const expiry = `${String(card.expirationMonth).padStart(2, "0")}/${card.expirationYear}`;
      summary.textContent = `${card.brand} ending in ${card.last4} - Expires ${expiry}`;
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "account-card-remove";
      removeButton.textContent = "Remove";
      removeButton.setAttribute("aria-label", `Remove ${card.brand} ending in ${card.last4}`);
      removeButton.addEventListener("click", () => this.removeCard(card.id));
      item.append(summary, removeButton);
      this.cardList.append(item);
    });
  }

  async saveCard() {
    const expiration = /^(0[1-9]|1[0-2])\/([0-9]{2})$/.exec(this.cardExpiration.value.trim());
    if (!expiration) {
      this.cardStatus.textContent = "Enter the expiry as MM/YY, for example 08/30.";
      return;
    }

    try {
      const profile = await saveDemoCard({
        brand: this.cardBrand.value,
        last4: this.cardLast4.value.trim(),
        expirationMonth: Number(expiration[1]),
        expirationYear: 2000 + Number(expiration[2])
      });
      this.renderCards(profile.cards);
      this.cardForm.reset();
      this.cardStatus.textContent = "Demo card saved.";
    } catch (error) {
      console.error("Unable to save demo card:", error);
      this.cardStatus.textContent = error instanceof Error ? error.message : "Could not save the demo card.";
    }
  }

  async removeCard(cardId) {
    try {
      const profile = await removeDemoCard(cardId);
      this.renderCards(profile.cards);
      this.cardStatus.textContent = "Card removed.";
    } catch (error) {
      console.error("Unable to remove saved card:", error);
      this.cardStatus.textContent = error instanceof Error ? error.message : "Could not remove the card.";
    }
  }

  async updateAddress() {
    try {
      const profile = await updateAccountAddress(this.addressInput.value);
      this.address.textContent = profile.address;
      this.addressInput.value = profile.address;
      this.addressStatus.textContent = "Address updated.";
    } catch (error) {
      console.error("Unable to update account address:", error);
      this.addressStatus.textContent = error instanceof Error ? error.message : "Could not update the address.";
    }
  }

  async updatePassword() {
    if (this.newPassword.value !== this.confirmPassword.value) {
      this.passwordStatus.textContent = "The new passwords do not match.";
      return;
    }

    try {
      await changeAccountPassword(this.currentPassword.value, this.newPassword.value);
      this.currentPassword.value = "";
      this.newPassword.value = "";
      this.confirmPassword.value = "";
      this.passwordStatus.textContent = "Password updated.";
    } catch (error) {
      console.error("Unable to update account password:", error);
      this.passwordStatus.textContent = error instanceof Error ? error.message : "Could not update the password.";
    }
  }

  async signOut() {
    try {
      await flushAccountCartChanges();
    } catch (error) {
      console.error("Unable to save the account cart before signing out:", error);
      this.status.textContent = "Your cart could not be saved. You are still signed in; please try again.";
      this.status.hidden = false;
      return;
    }

    try {
      await signOutOfAccount();
    } catch (error) {
      console.error("Unable to sign out:", error);
      resetAccountCartAfterSignOut();
      this.showSignedOut("You were signed out on this device, but the server could not confirm it.");
      return;
    }

    resetAccountCartAfterSignOut();
    this.showSignedOut("You have signed out.");
  }

  showSignedOut(message) {
    this.details.hidden = true;
    this.emptyState.hidden = false;
    this.status.textContent = message;
    this.status.hidden = false;
  }
}
