# KJ's Shop

A responsive storefront project for KJ's Shop, built around the Google Cert-Shop design.

## Pages and features

- `public/html/index.html` is the home page.
- `public/html/shoes.html` is the shoes catalog page.
- `public/html/new-arrivals.html` shows products marked as new releases in the catalog.
- `public/html/search.html` searches products across shoe and clothing categories.
- The home page's **Shop Now** button scrolls to the category links.
- The **Shoes** category opens the shoes page.
- `public/data/products.json` stores unique integer product IDs, categories, names, prices, sale prices, new-release status, and image details. Product IDs are exposed on catalog cards as `data-product-id`. A `null` sale value means the product is not on sale.
- The shoes page loads shoe products from the shared JSON file and filters them as shoppers search; clothing products remain in the data for clothing pages.
- `public/css/styles.css` contains the storefront styles and responsive layouts.
- `public/scripts/frontend/` contains browser scripts, including page controllers, product validation, and catalog rendering.
- `public/scripts/backend/` contains PostgreSQL read and write scripts.

Bootstrap 4.6.2 styles and the Anton/Oswald fonts are loaded from CDNs, so an internet connection is needed to load them.

## PostgreSQL product import

The JSON products include a `birthDate` used by the PostgreSQL writer for the table's `product-birth` column. New releases are dated within the current week; other products are dated six months earlier. Run `node public/scripts/backend/databaseWriter-pgres.js` with the PostgreSQL connection configured through the standard `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, and `PGPASSWORD` environment variables. The writer uses the JSON IDs, upserts rows by `product-id`, and advances the identity sequence.

## Project structure

```text
public/
  html/          HTML pages
  css/            Storefront styles
  scripts/
    frontend/     Browser data store, catalog renderer, page controllers, and entry point
    backend/      PostgreSQL reader and writer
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
