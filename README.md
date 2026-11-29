# KJ's Shop

A responsive storefront project for KJ's Shop, built around the Google Cert-Shop design.

## Pages and features

- `public/html/index.html` is the home page.
- `public/html/shoes.html` is the shoes catalog page.
- `public/html/new-arrivals.html` shows products marked as new releases in the catalog.
- `public/html/search.html` searches products across shoe and clothing categories.
- The home page's **Shop Now** button scrolls to the category links.
- The **Shoes** category opens the shoes page.
- Product pages fetch product records from PostgreSQL through the `/api/products` Firebase Function. The database supplies product IDs, categories, names, prices, sale prices, birth dates, and image details. Product IDs are exposed on catalog cards as `data-product-id`.
- The shoes page loads shoe products from the database API and filters them as shoppers search.
- `public/css/styles.css` contains the storefront styles and responsive layouts.
- `public/scripts/frontend/` contains browser scripts, including page controllers, product validation, and catalog rendering.
- `public/scripts/backend/` contains the browser-side product API reader.
- `functions/` contains the Firebase API and PostgreSQL reader.

Bootstrap 4.6.2 styles and the Anton/Oswald fonts are loaded from CDNs, so an internet connection is needed to load them.

## PostgreSQL product API

The website requests `/api/products`; Firebase Hosting rewrites that route to a Cloud Function that reads `public."Products"` directly. The table must include `product-id`, `product-category`, `product-name`, `product-price`, `product-sale`, `product-birth`, `product-image`, and `product-image-alt`. The API marks products with a birth date in the current week as new releases.

Before deploying, configure the database connection as Firebase Function secrets: `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, and `PGSSL` (`true` or `false`). For example, run `firebase functions:secrets:set PGPASSWORD` and enter the value when prompted; repeat for each setting. `PGHOST` must be reachable from Google Cloud; `localhost` refers to the Cloud Function itself, not your computer.

To test the reader directly from Node, copy the template and edit the ignored local file:

```bash
cp functions/.secret.local.example functions/.secret.local
```

Replace the placeholders in `functions/.secret.local`, then run `node functions/databaseReader-pgres.js` from the repository root. The direct reader loads that ignored file automatically. Never commit or share `functions/.secret.local`.

## Project structure

```text
public/
  html/          HTML pages
  css/            Storefront styles
  scripts/
    frontend/     Browser data store, catalog renderer, page controllers, and entry point
    backend/      Browser-side API reader
  data/           Legacy product data file (not used by the website)
  Images/         Product, logo, and inspiration images
  google-cert/    Design reference files
functions/        Firebase API and PostgreSQL reader
```

## Preview locally

Create `functions/.secret.local` from `functions/.secret.local.example` and enter the PostgreSQL settings for your local database. This file is ignored by Git. Then start the Firebase Hosting and Functions emulators from the project root:

```bash
npx -y firebase-tools@latest emulators:start --only hosting,functions
```

Open the site at <http://localhost:5000>. For local PostgreSQL, set `PGHOST=localhost` and `PGSSL=false` in `functions/.secret.local`; for deployed Functions, use a database host reachable from Google Cloud.

## Firebase Hosting

Firebase Hosting serves files from `public/`, rewrites `/api/products` to the PostgreSQL Cloud Function, and directs other site routes to `public/html/index.html`.

To deploy, use the Firebase CLI in a project configured for the correct Firebase project:

```sh
firebase deploy --only functions,hosting
```

## Design references

The PDF, Figma file, and project details are stored in `public/google-cert/`.
