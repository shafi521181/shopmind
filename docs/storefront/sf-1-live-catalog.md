# SF-1 live catalog

## Endpoints

| Use | Request |
|---|---|
| Shop, category, brand, search | `GET /api/v1/catalog/products` plus `GET /api/v1/catalog/facets` |
| Featured rail | `featured=1` and `sort=featured` |
| New arrivals | `sort=newest` |
| Deals and homepage offers | `on_sale=1` (active variant compare-at greater than price) |
| Product page | `GET /api/v1/catalog/products/{slug}` |
| Brands | `GET /api/v1/catalog/brands` |
| Categories | `GET /api/v1/catalog/categories` |

Cards use the API id, slug, price, compare-at price, availability, image, brand, category, and default variant. Missing images use `/placeholders/product.svg`.

One stored image URL still points at `http://127.0.0.1:8000/storage/...` (the linen shirt). The file host is the old app URL. This checkpoint did not rewrite media rows.

## What is not invented

- Best sellers: `resolveProductsForSection` returns an empty list for `best_sellers` and `trending`. The rail says sales ranking is not available. The nav label is **Featured**, and that sort is `is_featured` order, not sales volume.
- AI “Selected for You”: `POST /ai/recommend` only. A failure does not fill the rail with featured products.
- Discounts: only when compare-at is higher than price. Deals in the dev database: 2 products (linen shirt, M4 widget).
- Reviews: the product page reviews tab stays empty unless the product payload includes reviews.
- Stock quantities are not shown. Status labels are In stock, Low stock, or Out of stock.

## Dev catalog observed

`GET /catalog/products?per_page=12` returned total 17. Featured total 9. On-sale total 2.
