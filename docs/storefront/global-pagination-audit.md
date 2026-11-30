# Global Pagination — Audit (§01)

**Scope:** every customer-facing storefront route (`storefront/src/app/(storefront)`), 2026-11-19.
**Admin DataTables pagination:** out of scope and untouched.

## Implementations found before this phase

| # | Implementation | Where | Behaviour | Problem |
|---|---|---|---|---|
| 1 | `components/ui/Pagination.tsx` | Dev gallery, `ListingPagination` | Prev/Next + numbers, `<button>`s | No Load More, no progress, not crawlable links |
| 2 | `features/catalog/components/ListingPagination.tsx` | `ProductListingView` (generic categories) | Wrapper over #1 via `router.push` | Full server round trip per page; separate code path |
| 3 | Static markup in `ShopCatalogyView` | `/shop` | Hard-coded "Showing 12 of 128", pages `1 2 3 … 11`, "Load Next 12 Pieces" | **Fake totals and page counts**; buttons did nothing |
| 4 | Static markup in `CategoryElectronicsView` | `/categories`, `/categories/electronics`, `/categories/audio-tech` | Hard-coded counts and page buttons over fixture cards | Fake totals; not wired to the catalog |
| 5 | Static markup in `AiSearchResultsDesignView` | `/search` | Hard-coded result count and page buttons | Fake totals; fixture cards with invented ratings/AI notes |
| 6 | Static markup in `DealsDesignView` | `/deals` | Hard-coded "Load more deals" + count | Fake totals; fixture deal cards |

Five separate implementations, four of which displayed invented totals.

## Route coverage matrix

| Route | Data source | Paginated listing? | Decision |
|---|---|---|---|
| `/shop` | Catalog API `GET /catalog/products` | Yes | **Migrated** |
| `/categories` | Catalog API (scoped to `electronics`) | Yes | **Migrated** |
| `/categories/electronics`, `/categories/audio-tech` | Catalog API, category-scoped | Yes | **Migrated** |
| `/categories/[slug]` (generic, `ProductListingView`) | Catalog API, category-scoped | Yes | **Migrated** |
| `/search` | Catalog API with `q` | Yes | **Migrated** |
| `/deals` | Catalog API with `on_sale=1` (new) | Yes | **Migrated** |
| `/journal` | CMS page; `blog_grid` section capped by editor `limit` (default 6); 0 published articles | No listing exists | Excluded — see below |
| `/journal/[slug]` | Article detail | No | Excluded (detail page) |
| `/products/[slug]` (reviews, related) | PDP; no public reviews API; related = small curated set | No | Excluded |
| `/brands`, `/brands/[slug]` | Static Design fixtures (no catalog fetch) | No real data | Excluded |
| `/deals/[slug]` | Campaign product set (small, curated) | No | Excluded |
| `/wishlist`, `/compare` | Client local state | No | Excluded |
| `/account/orders` (+ returns etc.) | Local/session data | No | Excluded |
| `/` home | Carousels and hero banners | No | Excluded (§14) |
| `/cart`, `/checkout`, `/orders/*` | Commerce flow | No | Excluded (§14) |
| `/help`, `/contact`, `/about`, `/corporate`, policies, auth pages | Content/forms | No | Excluded |

## Exclusion notes

- **Journal / blog.** No paginated blog listing exists: the live Journal is a CMS composition whose
  `blog_grid` section shows an editor-chosen number of articles, and the fallback is static Design
  content. The development database has 0 published articles, so a new listing could not be
  browser-verified. `paginationCopy.articles` ("Load More Articles") is ready for when a real
  Journal listing is built. **Not migrated.**
- **PDP reviews.** There is no public reviews endpoint; `paginationCopy.reviews` ("Load More
  Reviews") is ready but unused. **Not migrated.**
- **Brands.** Both brand pages render Stitch fixture data, including a fixture product grid on brand
  detail. Wiring them to the catalog is a separate data-integration task.
