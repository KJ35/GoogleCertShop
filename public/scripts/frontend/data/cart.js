function isValidCartItem(item) {
  return item && Number.isSafeInteger(item.id) && item.id > 0
    && typeof item.name === "string"
    && Number.isFinite(item.price)
    && item.price >= 0
    && Number.isSafeInteger(item.quantity)
    && item.quantity > 0;
}

export default class Cart {
  constructor(storage = window.localStorage) {
    this.storage = storage;
    this.storageKey = "kjs-shop-cart";
    this.items = this.load();
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("cartchange", event => {
        if (event.detail?.source !== this && Array.isArray(event.detail?.items)) {
          this.items = event.detail.items.map(item => ({ ...item }));
        }
      });
    }
  }

  load() {
    try {
      const saved = JSON.parse(this.storage.getItem(this.storageKey));
      return Array.isArray(saved) ? saved.filter(isValidCartItem) : [];
    } catch (error) {
      console.warn("Unable to load the shopping cart:", error);
      return [];
    }
  }

  save() {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.items));
    } catch (error) {
      console.warn("Unable to save the shopping cart:", error);
    }

    if (typeof window !== "undefined"
      && typeof window.dispatchEvent === "function"
      && typeof CustomEvent !== "undefined") {
      window.dispatchEvent(new CustomEvent("cartchange", {
        detail: {
          count: this.getCount(),
          items: this.getItems(),
          source: this
        }
      }));
    }
  }

  replaceItems(items) {
    if (!Array.isArray(items) || items.some(item => !isValidCartItem(item))) {
      throw new Error("Cannot replace the cart with invalid items.");
    }
    this.items = items.map(item => ({ ...item }));
    this.save();
  }

  add(product, quantity = 1) {
    if (!product || !Number.isSafeInteger(product.id) || product.id < 1
      || typeof product.name !== "string"
      || !Number.isFinite(product.price)
      || !Number.isSafeInteger(quantity) || quantity < 1) {
      throw new Error("Cannot add an invalid product to the cart.");
    }

    const existing = this.items.find(item => item.id === product.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        imageAlt: product.imageAlt,
        quantity
      });
    }
    this.save();
  }

  remove(productId) {
    this.items = this.items.filter(item => item.id !== productId);
    this.save();
  }

  setQuantity(productId, quantity) {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      this.remove(productId);
      return;
    }

    const item = this.items.find(cartItem => cartItem.id === productId);
    if (item) {
      item.quantity = quantity;
      this.save();
    }
  }

  clear() {
    this.items = [];
    this.save();
  }

  getItems() {
    return this.items.map(item => ({ ...item }));
  }

  getCount() {
    return this.items.reduce((count, item) => count + item.quantity, 0);
  }

  getSubtotal() {
    return this.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  getTax() {
    return this.getSubtotal() * 0.0532142857;
  }

  getTotal() {
    return this.getSubtotal() + this.getTax();
  }
}
