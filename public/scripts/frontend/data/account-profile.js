const sessionTokenKey = "kjs-shop-session";
const unavailableApiMessage = [
  "The local account API is unavailable.",
  "Start the Firebase Hosting and Functions emulators, then open the site through the Hosting emulator."
].join(" ");

function validateAuthenticationResult(result) {
  const user = validateAccountUser(result?.user);
  if (typeof result?.sessionToken !== "string" || !result.sessionToken
    || !user) {
    throw new Error("The account API returned incomplete account information.");
  }
  return user;
}

function validateAccountUser(user) {
  if (!user || typeof user.id !== "string"
    || typeof user.firstName !== "string" || typeof user.lastName !== "string"
    || typeof user.email !== "string" || typeof user.address !== "string"
    || !Array.isArray(user.cards)
    || user.cards.some(card => !card || typeof card.id !== "string" || !card.id
      || typeof card.brand !== "string"
      || typeof card.last4 !== "string" || !/^[0-9]{4}$/.test(card.last4)
      || !Number.isInteger(card.expirationMonth) || card.expirationMonth < 1 || card.expirationMonth > 12
      || !Number.isInteger(card.expirationYear) || card.expirationYear < 2000)) {
    throw new Error("The account API returned incomplete account information.");
  }
  return user;
}

function validateCartItems(items) {
  if (!Array.isArray(items) || items.length > 100) {
    throw new Error("The account API returned an invalid cart.");
  }

  const productIds = new Set();
  return items.map(item => {
    if (!item || !Number.isSafeInteger(item.id) || item.id < 1
      || productIds.has(item.id)
      || typeof item.name !== "string" || !item.name.trim() || item.name.length > 200
      || !Number.isFinite(item.price) || item.price < 0
      || !Number.isSafeInteger(item.quantity) || item.quantity < 1
      || (item.image !== undefined && (typeof item.image !== "string" || item.image.length > 500))
      || (item.imageAlt !== undefined && (typeof item.imageAlt !== "string" || item.imageAlt.length > 500))) {
      throw new Error("The account API returned an invalid cart.");
    }

    productIds.add(item.id);
    return {
      id: item.id,
      name: item.name.trim(),
      price: item.price,
      image: item.image ?? "",
      imageAlt: item.imageAlt ?? "",
      quantity: item.quantity
    };
  });
}

async function requestAccountApi(action, { method = "GET", body, token } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`../api/accounts/${action}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch (error) {
    throw new Error(unavailableApiMessage, { cause: error });
  }

  let result;
  try {
    result = await response.json();
  } catch (error) {
    throw new Error(unavailableApiMessage, { cause: error });
  }

  if (!response.ok) {
    const apiError = new Error(result.error || `Account API request failed: ${response.status}`);
    apiError.status = response.status;
    throw apiError;
  }

  return result;
}

export async function createAccount(profile) {
  const result = await requestAccountApi("signup", { method: "POST", body: profile });
  const user = validateAuthenticationResult(result);
  window.localStorage.setItem(sessionTokenKey, result.sessionToken);
  return user;
}

export async function signInToAccount(email, password) {
  const result = await requestAccountApi("signin", {
    method: "POST",
    body: { email, password }
  });
  const user = validateAuthenticationResult(result);
  window.localStorage.setItem(sessionTokenKey, result.sessionToken);
  return user;
}

export async function loadCurrentAccountProfile() {
  const token = getSessionToken();
  if (!token) {
    return null;
  }

  try {
    const result = await requestAccountApi("me", { token });
    return validateAccountUser(result.user);
  } catch (error) {
    if (error.status === 401) {
      clearSessionToken();
      return null;
    }
    throw error;
  }
}

export async function loadAccountCart() {
  const token = getSessionToken();
  if (!token) {
    throw new Error("Sign in to load your saved cart.");
  }

  try {
    const result = await requestAccountApi("cart", { token });
    return validateCartItems(result.items);
  } catch (error) {
    if (error.status === 401) {
      clearSessionToken();
    }
    throw error;
  }
}

export async function saveAccountCart(items) {
  const token = getSessionToken();
  if (!token) {
    throw new Error("Sign in to save your cart to your account.");
  }

  const validatedItems = validateCartItems(items);
  try {
    const result = await requestAccountApi("cart", {
      method: "PUT",
      body: { items: validatedItems },
      token
    });
    return validateCartItems(result.items);
  } catch (error) {
    if (error.status === 401) {
      clearSessionToken();
    }
    throw error;
  }
}

function getSessionToken() {
  const sharedToken = window.localStorage.getItem(sessionTokenKey);
  if (sharedToken) {
    return sharedToken;
  }

  const tabToken = window.sessionStorage.getItem(sessionTokenKey);
  if (tabToken) {
    window.localStorage.setItem(sessionTokenKey, tabToken);
  }
  return tabToken;
}

function clearSessionToken() {
  window.localStorage.removeItem(sessionTokenKey);
  window.sessionStorage.removeItem(sessionTokenKey);
}

export async function updateAccountAddress(address) {
  const token = getSessionToken();
  if (!token) {
    throw new Error("Sign in again before updating your address.");
  }

  const result = await requestAccountApi("address", {
    method: "PATCH",
    body: { address },
    token
  });
  return validateAccountUser(result.user);
}

export async function changeAccountPassword(currentPassword, newPassword) {
  const token = getSessionToken();
  if (!token) {
    throw new Error("Sign in again before changing your password.");
  }

  return requestAccountApi("password", {
    method: "POST",
    body: { currentPassword, newPassword },
    token
  });
}

export async function saveDemoCard(cardDetails) {
  const token = getSessionToken();
  if (!token) {
    throw new Error("Sign in again before saving a card.");
  }

  const result = await requestAccountApi("cards", {
    method: "POST",
    body: cardDetails,
    token
  });
  return validateAccountUser(result.user);
}

export async function removeDemoCard(cardId) {
  const token = getSessionToken();
  if (!token) {
    throw new Error("Sign in again before removing a card.");
  }

  const result = await requestAccountApi("cards", {
    method: "DELETE",
    body: { id: cardId },
    token
  });
  return validateAccountUser(result.user);
}

export async function signOutOfAccount() {
  const token = getSessionToken();
  if (!token) {
    return;
  }

  try {
    await requestAccountApi("signout", { method: "POST", token });
  } finally {
    clearSessionToken();
  }
}
