# AI-2C.1 filters, sorting, and pagination

## Hard filters

Explicit request filters stay. Query-derived values fill a key only when the request left it empty, except price:

- `max_price` becomes `min(explicit, parsed)` when both exist
- `min_price` becomes `max(explicit, parsed)` when both exist

Those bounds are applied to `default_price_amount_minor` after candidate ids are chosen. Relevance order cannot put an over-budget product back in.

`green saree` sets `variant_color=green` when the UI did not. The isolated red silk saree was excluded. The shared product has a green variant and was returned. The card price stayed the catalog default, ৳2,250, not a search-index price.

`under 2200` on the shared catalog returned total 0. `under 2500` returned the saree. `under 1000` on the fixture excluded the ৳2,250 and ৳4,500 sarees and kept shirt cards at or below ৳1,000.

Category, brand, availability, sale, and attribute filters still go through `applyFilters`. The storefront still sends them from the listing query. This checkpoint did not add or remove a filter control.

## Sort

| `sort` | Order |
| --- | --- |
| `relevance` with rank ids | Lexical rank, then `products.id` |
| `price_asc` / `price_desc` | `default_price_amount_minor`, then `products.id` desc |
| `name` | `products.name`, then `products.id` desc |
| `featured` (storefront "best selling") | `is_featured`, `published_at`, then `products.id` desc |
| omitted or unknown | `published_at` desc, then `products.id` desc |

There is no popularity or sales rank. The storefront sort control still offers Best Match, Newest, Price Low to High, and Price High to Low. Best Match sends `relevance` only when `q` is set.

The isolated price sort put the cheapest of 25 shirts first on page 1.

## Pagination

Totals are the eligible count inside the candidate cap (200), after publication and hard filters. Pages use the same `ORDER BY`, including `products.id`, so ties do not swap rows between pages.

Isolated `q=shirt`, `per_page=10`, `sort=price_asc`: `meta.total=25`, `meta.last_page=3`, page 1 and page 2 each had 10 ids and no shared ids.

The shared catalog has one published product. Search pages showed that one card and no pagination control. That is an honest total of 1, not a truncated pool. A catalog larger than 200 matches for one query would paginate only the capped pool. That limit is not production-scale search and is called out in the performance note.

The AI concierge path still caps lexical candidates at 50 inside `SqlCatalogSearchIndex`. That cap was not raised.
