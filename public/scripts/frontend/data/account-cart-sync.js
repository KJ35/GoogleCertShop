import Cart from "./cart.js";
import {
  loadAccountCart,
  loadCurrentAccountProfile,
  saveAccountCart
} from "./account-profile.js";

const cartOwnerKey = "kjs-shop-cart-owner";
const sessionTokenKey = "kjs-shop-session";
const cartSyncErrorMessage = "Your cart could not be saved to your account. It is still available in this browser.";

let activeUserId = null;
let isReady = false;
let isListening = false;
let pendingSaves = Promise.resolve();
let lastSaveError = null;
let initializationPromise = null;

function mergeCartItems(savedItems, guestItems) {
  const mergedItems = savedItems.map(item => ({ ...item }));

  guestItems.forEach(guestItem => {
    const savedItem = mergedItems.find(item => item.id === guestItem.id);
    if (!savedItem) {
      mergedItems.push({ ...guestItem });
      return;
    }

    const quantity = savedItem.quantity + guestItem.quantity;
    if (!Number.isSafeInteger(quantity)) {
      throw new Error("The merged cart quantity is too large.");
    }
    savedItem.quantity = quantity;
  });

  return mergedItems;
}

function emitCartSyncError(error) {
  console.error("Unable to save the account cart:", error);
  if (typeof window.dispatchEvent === "function" && typeof CustomEvent !== "undefined") {
    window.dispatchEvent(new CustomEvent("accountcartsyncerror", {
      detail: { message: cartSyncErrorMessage }
    }));
  }
}

function clearLocalAccountCart() {
  activeUserId = null;
  isReady = false;
  window.localStorage.removeItem(cartOwnerKey);
  new Cart().clear();
  isReady = true;
}

function queueCartSave(items) {
  const save = pendingSaves.then(() => saveAccountCart(items));
  pendingSaves = save.then(
    () => {
      lastSaveError = null;
      if (typeof window.dispatchEvent === "function" && typeof CustomEvent !== "undefined") {
        window.dispatchEvent(new CustomEvent("accountcartsyncsuccess"));
      }
    },
    error => {
      lastSaveError = error;
      if (error.status === 401) {
        clearLocalAccountCart();
      }
      emitCartSyncError(error);
    }
  );
  return pendingSaves;
}

export function installAccountCartSync() {
  if (isListening || typeof window === "undefined") {
    return;
  }
  isListening = true;

  window.addEventListener("cartchange", event => {
    if (isReady && activeUserId && Array.isArray(event.detail?.items)) {
      queueCartSave(event.detail.items);
    }
  });

  window.addEventListener("storage", event => {
    if (event.key !== sessionTokenKey) {
      return;
    }

    if (event.newValue) {
      initializeAccountCart().catch(emitCartSyncError);
      return;
    }

    window.sessionStorage.removeItem(sessionTokenKey);
    clearLocalAccountCart();
  });
}

export async function activateAccountCart(profile) {
  if (!profile || typeof profile.id !== "string" || !profile.id) {
    throw new Error("Cannot load a cart without an authenticated account.");
  }

  isReady = false;
  activeUserId = null;
  const cart = new Cart();
  const ownerId = window.localStorage.getItem(cartOwnerKey);
  const savedItems = await loadAccountCart();
  let accountItems = savedItems;

  if (!ownerId) {
    const guestItems = cart.getItems();
    accountItems = mergeCartItems(savedItems, guestItems);
    if (guestItems.length > 0) {
      accountItems = await saveAccountCart(accountItems);
    }
  }

  cart.replaceItems(accountItems);
  window.localStorage.setItem(cartOwnerKey, profile.id);
  activeUserId = profile.id;
  isReady = true;
  return accountItems;
}

async function initializeAccountCartState() {
  isReady = false;
  activeUserId = null;
  const profile = await loadCurrentAccountProfile();
  if (!profile) {
    if (window.localStorage.getItem(cartOwnerKey)) {
      clearLocalAccountCart();
    } else {
      isReady = true;
    }
    return null;
  }

  try {
    await activateAccountCart(profile);
  } catch (error) {
    if (error.status === 401) {
      clearLocalAccountCart();
      return null;
    }
    throw error;
  }
  return profile;
}

export function initializeAccountCart() {
  if (!initializationPromise) {
    initializationPromise = initializeAccountCartState()
      .finally(() => { initializationPromise = null; });
  }
  return initializationPromise;
}

export async function flushAccountCartChanges() {
  await pendingSaves;
  if (lastSaveError) {
    throw lastSaveError;
  }
  if (activeUserId) {
    await saveAccountCart(new Cart().getItems());
    lastSaveError = null;
  }
}

export function resetAccountCartAfterSignOut() {
  clearLocalAccountCart();
}

