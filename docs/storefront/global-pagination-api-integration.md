# Global Pagination — Laravel API Integration (§09)

## Endpoint reused

`GET /api/v1/catalog/products` (`PublicProductController@index` → `ProductQueryService`).
No new endpoint. The storefront never requests more than one page at a time.

| Param | Storefront source | Notes |
|---|---|---|
| `page` | `?page` / Load More target | 1-based |
| `per_page` | `PRODUCT_PAGE_SIZE` = 12 (or `?pageSize`) | Server caps apply |
| `q` | `?q` | |
| `category` | Route slug (wins) or `?category` | |
| `brand` | `?brand` (multi) | **Now accepts comma-separated slugs/ids (any match)** |
| `min_price` / `max_price` | `?minPrice` / `?maxPrice` (major units) | **Storefront now multiplies by 100**; API filters on `default_price_amount_minor` |
| `sort` | `?sort` | `relevance` → `newest`, `best_selling` → `featured` |
| `on_sale` | Implied by `/deals` (never in the URL) | **New filter** |

Response `meta` (`current_page`, `per_page`, `total`, `last_page`) is adapted by
`liveSearchProducts` → `PaginatedProductResponse` → `toProductPageResult` → `PageResult<Product>`.
Totals always come from `meta.total` of the scoped query.

## Backend changes

| File | Change | Why |
|---|---|---|
| `backend/app/Services/Catalog/ProductQueryService.php` | `orderByDesc('id')` appended after every sort | Unique tie-breaker: without it, products with equal sort keys could repeat or be skipped across pages |
| same | `brand` accepts arrays or comma lists; unknown brands → empty result (`whereRaw('1 = 0')`) | Storefront multi-brand filter previously sent a list the API ignored |
| same | `on_sale` filter: product has an `active` variant with `compare_at_amount_minor > price_amount_minor` and the sale window (`sale_starts_at`/`sale_ends_at`) open now | `/deals` needed a real scoped total instead of a static one |
| `backend/app/Http/Controllers/Api/V1/Catalog/PublicProductController.php` | `on_sale` added to `index` and `facets` `only()` lists | Pass the filter through |
| `backend/app/Services/Cms/CmsArticleService.php` (`publicList`) | `orderByDesc('id')` tie-breaker | Same determinism rule for articles (future Journal listing) |

Tests: `backend/tests/Feature/Api/V1/Catalog/PublicCatalogPaginationTest.php`
- 25 products with identical `published_at`, `per_page=12`: pages 1–3 are disjoint and together contain all 25; `meta.total = 25`, `last_page = 3`.
- `on_sale=1` excludes full-price, expired-sale and future-sale products.
- Comma-separated brands match either brand; a nonexistent brand returns 0.

## Storefront service changes

| File | Change |
|---|---|
| `storefront/src/services/live/catalog-api.ts` | Minor-unit price conversion, `on_sale`, `AbortSignal` forwarded to `apiClient` |
| `storefront/src/services/catalog.ts` | `searchProducts(query, { signal })`; fixture `onSale` parity; `loadProductListing` (clamps out-of-range page server-side); `toProductPageResult` |
| `storefront/src/lib/listing-query.ts` | Default page size 12; route category and `onSale` defaults win over URL params |
| `storefront/src/types/catalog.ts` | `ListingQuery.onSale` |

## Verified against the development database

- `GET /catalog/products?per_page=12` → total 17, page 1 = 12, page 2 = 5, no overlap (browser: union of both pages = 17 unique).
- Browser Load More issued exactly one request: `…/catalog/products?page=2&per_page=12&sort=newest`.
- `category=fashion-silks` → 13 (12 + 1); `audio-tech` → 1; `electronics` → 0; `on_sale=1` → 2; `q=qa` → 3.

## Known data issue (pre-existing, not fixed here)

`price_asc`/`price_desc` and price filters use `products.default_price_amount_minor`, which is
written only when a product is published (`ProductPublicationService`). Cards display the default
variant's current price. In the dev database some products were repriced after publishing, so the
live `price_asc` order looks unsorted on cards (e.g. ৳7,509 before ৳1,850). Pagination stays
deterministic and gap-free; the fix belongs to the pricing domain (keep the denormalised column in
sync on variant price changes, or sort by the default variant price).
