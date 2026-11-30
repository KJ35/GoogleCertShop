// Creates product cards for catalog pages.
import { isNewRelease } from "../utils/release-status.js";

export default class ProductCatalog {
  constructor() {
    this.priceFormatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    });
  }

  // Replace a product list with cards for the supplied products.
  renderProducts(products, container) {
    const cards = products.map(product => this.createProductCard(product));
    container.replaceChildren(...cards);
  }

  // Build a card with the product image, name, price, and applicable badges.
  createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";
    card.dataset.productId = product.id;
    card.dataset.search = product.name.toLowerCase();
    card.tabIndex = 0;
    card.setAttribute("role", "link");
    card.setAttribute("aria-label", `View ${product.name} details`);
    card.addEventListener("click", () => this.openProduct(product.id));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.openProduct(product.id);
      }
    });

    const image = document.createElement("img");
    image.className = "product-image";
    image.src = new URL(`../${product.image}`, document.baseURI).href;
    image.alt = product.imageAlt;
    card.append(image);

    const info = document.createElement("div");
    info.className = "product-info";
    const name = document.createElement("h2");
    name.textContent = product.name;
    const details = document.createElement("p");
    details.textContent = "View details";
    info.append(name, details);
    card.append(info);

    const price = document.createElement("div");
    price.className = "product-price";

    if (product.sale !== null) {
      const originalPrice = document.createElement("del");
      originalPrice.textContent = this.priceFormatter.format(product.price);
      price.append(originalPrice);
    }

    const currentPrice = document.createElement("strong");
    currentPrice.textContent = this.priceFormatter.format(product.sale ?? product.price);
    price.append(currentPrice);

    if (isNewRelease(product)) {
      price.append(this.createBadge("New Release!", "product-badge-new"));
    } else if (product.sale !== null) {
      const discount = Math.round(((product.price - product.sale) / product.price) * 100);
      price.append(this.createBadge(`${discount}% Off`, "product-badge-sale"));
    }

    card.append(price);
    return card;
  }

  openProduct(productId) {
    window.location.assign(new URL(`../html/product.html?id=${productId}`, document.baseURI).href);
  }

  // Create a badge element with the supplied label and CSS class.
  createBadge(label, className) {
    const badge = document.createElement("span");
    badge.className = `product-badge ${className}`;
    badge.textContent = label;
    return badge;
  }
}
