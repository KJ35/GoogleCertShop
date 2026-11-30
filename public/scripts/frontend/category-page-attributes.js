export function setCategoryAttributes() {
  const pageConfig = [
    ["all", "#shop-status", "#shop-products"],
    ["clothing", "#clothing-status", "#clothing-products"],
    ["features", "#features-status", "#features-products"],
    ["sales", "#sales-status", "#sales-products"]
  ];

  for (const [category, statusSelector, productsSelector] of pageConfig) {
    const status = document.querySelector(statusSelector);
    const products = document.querySelector(productsSelector);
    if (!status || !products) continue;
    status.dataset.categoryStatus = "";
    products.dataset.categoryProducts = "";
    products.dataset.category = category;
  }
}
