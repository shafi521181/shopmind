# Global Pagination — Final Report (§20)

**Status:** implemented and verified on every storefront route that has a paginated data source.
Not deployed, not committed. Journal and PDP reviews are **not** migrated (no listing / no API),
so this is not "global" for those content types.

## 1. Routes audited
All 40+ storefront routes under `app/(storefront)` (matrix in `global-pagination-audit.md`).
Six render paginated product listings; the rest are details, flows, content, or carousels.

## 2. Implementations found
Six: a generic `ui/Pagination` button component, a `ListingPagination` wrapper with full
server round trips, and four static Design mock-ups (`/shop`, electronics category, `/search`,
`/deals`) that displayed invented totals such as "Showing 12 of 128" and `1 2 3 … 11`.

## 3. Shared components
`lib/pagination-utils.ts`, `hooks/useHybridPagination.ts`, `components/pagination/`
(`HybridPagination`, `PaginationNumbers`, `PaginationProgress`, `LoadMoreButton`,
`PaginationSkeletonGrid`), plus the catalog binding `features/catalog/hooks/useProductListing.ts`.
The two legacy components were deleted.

## 4. Pages migrated
`/shop`, `/categories`, `/categories/electronics`, `/categories/audio-tech`, generic
`/categories/[slug]`, `/search`, `/deals`. These views now render real catalog products at 12 per page.
Fields the API lacks (ratings, review counts, AI notes, fake facet counts, delivery/battery filters,
"Atelier Rating" sort, discount-% filter) were removed instead of being shown.

## 5. Pages excluded
Journal (CMS section with editor limit; 0 articles), PDP reviews (no public API), brand pages
(static fixtures), campaign detail, wishlist, compare, account lists, home carousels, cart,
checkout, content and auth pages.

## 6. Backend API changes
`ProductQueryService`: unique `id` tie-breaker on every sort, comma-separated `brand`, new
`on_sale` filter (active variant, compare-at > price, open sale window). Controller passes
`on_sale`. `CmsArticleService::publicList` tie-breaker. 3 new feature tests. Storefront fixed a
pre-existing 100× price-filter unit bug (major vs minor units).

## 7. Number pagination
Replaces items, pushes `?page=N` while keeping other params, scrolls to the listing, disables
the ends, and uses ellipsis layouts. Deep links render server-side, and out-of-range pages clamp to the last page.
Verified in browser + Playwright.

## 8. Load More
Appends the next page with ID dedupe, updates count/progress/label ("Load Next 5 Pieces" →
hidden), and shows a busy state. One request per click (`page=N&per_page=12`). Live 12→17 and 12→13 verified.

## 9. Filter/sort integration
Any filter, sort, category pill or search query drops `page`, re-renders page 1 on the server and
resets client state. In-flight requests are aborted and stale appends are discarded by the generation guard.
Verified: sort, brand, category pill, search query (browser), sort and query (Playwright).

## 10. URL state
`?page=N` is crawlable, deep-linkable and works with Back/Forward. Load More leaves the URL on the start
page by design (documented in the architecture doc).

## 11. Browser results
All checks in `global-pagination-test-results.md` passed in fixture and live modes, 0 dev-overlay
issues, and no overflow from 360 px to 1920 px. Keyboard could not be driven in the Cursor browser
(no OS focus), so Playwright covers it instead.

## 12. Automated tests
Vitest 111/111. Playwright pagination 20/20 (desktop + mobile). Laravel 196/196. Lint 0 errors,
`tsc` 0 errors, build succeeds. Smoke + accessibility E2E 55/58: the 3 failures are pre-existing
mobile axe issues on `/products/[slug]`, `/cart` and `/contact`, which this phase did not touch.

## 13. Limitations
- **Journal / reviews not migrated.** Copy entries exist, but there is no listing or API to bind to.
- **Live sort by price looks unsorted** because `products.default_price_amount_minor` is stale for
  repriced products (pre-existing pricing-data issue; details in the API integration doc).
- **Live facets are empty** (`facets: []` from the API), so sidebar filter lists are empty in live mode.
  Live mode also ignores `availability`/`attributes` filters (not sent to the API).
- **Electronics has 0 products** (fixture and dev DB), so pagination on `/categories` and
  `/categories/electronics` is verified via the identical view on `/categories/audio-tech`.
- **Deals** has only 1–2 on-sale products, so its numbered and Load More paths are shared code
  verified on other routes. The deal card shows a discount badge only when the product-level
  compare-at exceeds the price, so variant-only sales are listed without a badge.
- `page=99` renders the last page but keeps `page=99` in the URL.
- `ProductListingView` (generic categories) has no `<main>` landmark (pre-existing).
- The search hero is a controlled input, so text typed before hydration is dropped (pre-existing pattern).
- Fixture editorial blocks on `/shop` and `/search`, and the deals "Add to Bag" toast, remain Design fixture behaviour.
- Checkpoint F1 documentation (8 files) is still outstanding from the previous phase.
