# Global Pagination — Route Coverage (§03, §13)

Every migrated route uses the shared `useProductListing` → `useHybridPagination` →
`HybridPagination` path, page size **12**, and the total of **its own scoped query**.

| Route | View | Scope (query sent to API) | Copy | Layout notes |
|---|---|---|---|---|
| `/shop` | `ShopCatalogyView` | all published products + URL filters | `products` | Rows of 4 / 4 / rest around editorial inserts; appends join row 3 |
| `/categories` | `CategoryElectronicsView` | `category=electronics` | `products` | Same view as below |
| `/categories/electronics`, `/categories/audio-tech` | `CategoryElectronicsView` | `category=<slug>` (route wins over `?category`) | `products` | First 8 beside sidebar, rest + appends below |
| `/categories/<other>` | `ProductListingView` | `category=<slug>` | `products` | Generic grid |
| `/search` | `AiSearchResultsDesignView` | `q` + filters | `searchResults` | Hero search submits `q` (resets page) |
| `/deals` | `DealsDesignView` | `on_sale=1` + category/price filters | `deals` | Discount badge only when product-level compare-at > price |

## Per-route functional status

Legend: ✅ exercised in the browser, 🧪 exercised by Playwright (desktop + 390 px mobile),
◻ shared code path but not exercised on this route, — cannot occur at current data.

| Criterion (§18) | /shop | /categories, /categories/electronics | /categories/audio-tech | generic categories (home-living, fashion-silks) | /search | /deals |
|---|---|---|---|---|---|---|
| 1 Correct total | ✅🧪 12 fixture / 17 live | ✅ 0 fixture / 0 live | ✅🧪 4 fixture / 1 live | ✅🧪 3 fixture; 13 live | ✅🧪 12; “silk” 2; “qa” 3 live | ✅🧪 1 fixture / 2 live |
| 2 Page size 12 | ✅ live 12 + 5 | — | — | ✅ live 12 + 1 | ◻ | — |
| 3 Hidden when total ≤ size | ✅🧪 | ✅ empty state | ✅ live (1) | — | ✅🧪 | ✅🧪 |
| 4 Shown when total > size | ✅🧪 | — | ✅🧪 `pageSize=3` | ✅🧪 | ✅🧪 `pageSize=5` | — |
| 5 Page numbers | ✅🧪 | — | ◻ | ✅ `page=99` clamps to last | ✅🧪 | — |
| 6 Previous/Next | ✅🧪 | — | ✅ | ◻ | ◻ | — |
| 7 Load More | ✅🧪 live 12→17 | — | ✅ | ✅🧪 live 12→13 | ◻ | — |
| 8 Filters/sort reset | ✅🧪 sort, brand, category pill | ◻ | ◻ | ◻ | ✅🧪 query | ◻ selects wired, not operated |
| 9 No duplicates | ✅🧪 | — | ✅ | ✅🧪 | ✅ | ✅ |
| 10 No console errors | ✅ 0 issues | ✅ | ✅ | ✅ | ✅ | ✅ |

`pageSize` is an accepted URL parameter (`parseListingQuery`), used only to force multi-page
states with the 12-product fixture catalog; the default is always 12.

## Routes where pagination cannot appear with current data

- `/categories` and `/categories/electronics`: the `electronics` category has 0 published products
  in both the fixture set and the development database; the empty state renders and no pagination
  shows. The view is the same component verified on `/categories/audio-tech`.
- `/deals`: 1 fixture / 2 live on-sale products, below the 12 threshold. The numbered and Load
  More paths are identical code (`useProductListing`) verified elsewhere; Playwright verifies that
  the deal nav is absent at the scoped total.

## Not migrated

See `global-pagination-audit.md`: Journal (no listing, 0 articles), PDP reviews (no API), brands
(fixture-only pages), campaign detail, wishlist, compare, account lists, home carousels, cart, checkout.
