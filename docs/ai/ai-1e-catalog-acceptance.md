# AI-1E catalog acceptance

## Shared MySQL

BLOCKED for product acceptance. `GET /api/v1/catalog/products` total is 0. Draft exclusion, prices, variants, images, category, brand, sale, and pagination cannot be shown against live merchant rows because there are none. Missing slug `qa-1e-not-published` returned 404 five times.

## Isolated sqlite

PASS in `Ai1eIsolatedCatalogAcceptanceTest`.

- Published slugs are listed. `qa-1e-draft-shirt` is absent and its detail URL is 404.
- Shirt price is 150000 minor units (৳1,500).
- `max_price` of ৳2,000 includes the ৳1,500 shirt and excludes the ৳3,200 lamp.
- Category `qa-1e-home` returns the lamp.
- Brand `qa-1e-house` with `per_page=1` returns one row, `meta.total` 5, `meta.last_page` 5.
- `on_sale=1` returns only QA-1E Sale Shirt, compare-at 250000 minor units.
- Primary image URL equals `Storage::disk('public')->url('qa-1e/shirt.jpg')` and starts with `config('app.url') + '/storage/'`. In this application that config value is `http://127.0.0.1:8000/storage` because `APP_URL` is port 8000. The storefront rewrites `/storage/` paths to `NEXT_PUBLIC_API_ORIGIN` (`http://127.0.0.1:8001`). No live image request occurred, because MySQL has no media.

`APP_URL` was not changed.
