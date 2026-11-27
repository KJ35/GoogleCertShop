// Find the featured-product button and the category section it should reveal.
const shopNow = document.querySelector("#shop-now");

// Smoothly move shoppers from the hero to the category links.
shopNow.addEventListener("click", () => {
  document.querySelector("#shop").scrollIntoView({ behavior: "smooth" });
});
