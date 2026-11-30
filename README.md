# KJ's Shop

A responsive storefront project for KJ's Shop, built around the Google Cert-Shop design.

## Storefront pages and features

- `public/html/index.html` is the home page. Its **Shop Now** button opens New Arrivals.
- `public/html/shop.html` lists all products alphabetically.
- `public/html/shoes.html`, `clothing.html`, `features.html`, and `sales.html` show product collections.
- `public/html/new-arrivals.html` lists products released within the past 30 days.
- `public/html/search.html` searches product names across the catalog.
- `public/html/product.html` displays product details and lets shoppers select a quantity to add to the cart.
- `public/html/cart.html` shows cart items, quantities, and totals. Checkout is disabled when the cart is empty.
- Checkout saves a summary of the cart's items and totals before clearing it; the order-confirmation page displays that saved summary.
- Sign-in, sign-up, checkout, and order-confirmation pages provide the remaining storefront screens.
- Cart contents are stored in browser `localStorage` under `kjs-shop-cart`; the header badge updates when items are added or changed.
- `public/css/styles.css` contains storefront styles and responsive layouts.

Bootstrap 4.6.2 and the Anton/Oswald fonts are loaded from CDNs, so an internet connection is needed for those assets.

## Product data and fallback

The browser requests products from `/api/products`. Firebase Hosting routes that endpoint to a Cloud Function, which reads `public."Products"` from PostgreSQL. The browser validates the response, rejects empty or malformed product lists, and sorts valid products alphabetically.

If the API request fails or returns unusable data, the browser loads `public/data/products.json` instead. The fallback file is validated and sorted using the same rules. If both sources fail, the page displays a product-loading error. Keep the JSON file current so it can serve as a useful fallback.

Product records include an ID, category, name, price, optional sale price, birth date, image path, and image description. Products with a birth date within the previous 30 days (including today) are marked as new releases.

## PostgreSQL product API

The `public."Products"` table must include `product-id`, `product-category`, `product-name`, `product-price`, `product-sale`, `product-birth`, `product-image`, and `product-image-alt`.

Before deploying, configure these Firebase Function secrets: `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, and `PGSSL` (`true` or `false`). For example, run `firebase functions:secrets:set PGPASSWORD` and enter the value when prompted; repeat for each setting. `PGHOST` must be reachable from Google Cloud; `localhost` refers to the Cloud Function itself, not your computer.

To test the database reader directly from Node, copy the template and edit the ignored local file:

```bash
cp functions/.secret.local.example functions/.secret.local
```

Replace the placeholders in `functions/.secret.local`, then run `node functions/databaseReader-pgres.js` from the repository root. The direct reader loads that ignored file automatically. Never commit or share `functions/.secret.local`.

## Tests

Run all JavaScript tests from the repository root with:

```bash
node testing/run-tests.mjs
```

The tests use Node's built-in test runner and cover the frontend modules, product data validation and fallback behavior, cart operations, and Firebase Functions.

## Project structure

```text
public/
  html/          Storefront pages
  css/           Storefront styles
  scripts/
    frontend/
      pages/       Storefront page controllers
      components/  Reusable product catalog rendering
      data/        Cart state and persistence
      utils/       Shared release and category helpers
      vendor/      Bundled third-party scripts
      main.js      Frontend entry point
    backend/     Browser-side product API reader and JSON fallback
  data/          Local product data used when the API is unavailable
  Images/        Product, logo, and inspiration images
  google-cert/   Design reference files
functions/       Firebase API and PostgreSQL reader
testing/         JavaScript tests and the test runner
```

## Preview locally

Create `functions/.secret.local` from `functions/.secret.local.example` and enter the PostgreSQL settings for your local database. This file is ignored by Git. Then start the Firebase Hosting and Functions emulators from the project root:

```bash
npx -y firebase-tools@latest emulators:start --only hosting,functions
```

Open the site at <http://localhost:5000>. For local PostgreSQL, set `PGHOST=localhost` and `PGSSL=false` in `functions/.secret.local`; for deployed Functions, use a database host reachable from Google Cloud. If the PostgreSQL API is unavailable, product pages can use the local JSON fallback.

## Firebase Hosting

Firebase Hosting serves files from `public/` and rewrites `/api/products` to the PostgreSQL Cloud Function. To deploy, use the Firebase CLI in a project configured for the correct Firebase project:

```sh
firebase deploy --only functions,hosting
```

## Design references

The PDF, Figma file, and project details are stored in `public/google-cert/`.
