# KJ's Shop

A responsive storefront project for KJ's Shop, built around the Google Cert-Shop design.

## Pages and features

- `public/html/index.html` is the home page.
- `public/html/shoes.html` is the shoes catalog page.
- `public/html/new-arrivals.html` shows products marked as new releases in the catalog.
- `public/html/search.html` searches products across shoe and clothing categories.
- The home page's **Shop Now** button scrolls to the category links.
- The **Shoes** category opens the shoes page.
- `public/data/products.json` stores product categories, names, prices, sale prices, new-release status, and image details. A `null` sale value means the product is not on sale.
- The shoes page loads shoe products from the shared JSON file and filters them as shoppers search; clothing products remain in the data for clothing pages.
- `public/css/styles.css` contains the storefront styles and responsive layouts.
- `public/scripts/main.js` initializes the page controllers.
- `public/scripts/page-controller.js` provides shared page detection, required-element lookup, and an abstract initialization method.
- `public/scripts/databaseReader.js` loads, validates, and alphabetizes product data from the JSON file.
- `public/scripts/product-catalog.js` renders shared product cards.
- `public/scripts/home-page.js` extends the shared controller and handles home page interactions.
- `public/scripts/shoes-page.js` extends the shared controller and loads and filters the shoes catalog.
- `public/scripts/search-page.js` extends the shared controller and searches the full product catalog.
- `public/scripts/new-arrivals-page.js` extends the shared controller and displays only new-release products.

Bootstrap 4.6.2 styles and the Anton/Oswald fonts are loaded from CDNs, so an internet connection is needed to load them.

## Project structure

```text
public/
  html/          HTML pages
  css/            Storefront styles
  scripts/        Data store, catalog renderer, page controllers, entry point, and Bootstrap Material Design script asset
  data/           Product catalog JSON
  Images/         Product, logo, and inspiration images
  google-cert/    Design reference files
```

## Preview locally

With Python 3 installed, start a static server from the project root:

```sh
python3 -m http.server 8000 --directory public
```

Open the home page at <http://localhost:8000/html/index.html>, shoes page at <http://localhost:8000/html/shoes.html>, new arrivals page at <http://localhost:8000/html/new-arrivals.html>, or search page at <http://localhost:8000/html/search.html>. The local Python server does not apply Firebase Hosting rewrites.

## Firebase Hosting

Firebase Hosting serves files from `public/`. The rewrite in `firebase.json` directs site routes to `public/html/index.html`.

To deploy, use the Firebase CLI in a project configured for the correct Firebase project:

```sh
firebase deploy --only hosting
```

## Design references

The PDF, Figma file, and project details are stored in `public/google-cert/`.
