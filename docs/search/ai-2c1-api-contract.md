# AI-2C.1 API contract

## Endpoints

| Endpoint | Change |
| --- | --- |
| `GET /api/v1/catalog/products` | Same URL, auth, and pagination envelope. When `q` is non-empty and the search index has rows, retrieval uses AI-2B before the existing filters. |
| `GET /api/v1/catalog/facets` | Same URL. Facets use the same candidate preparation. |
| `GET /api/v1/ai/search` | Unchanged route, middleware (`throttle:ai`), and payload. Still `retrieval_mode=lexical_enhanced`, `ranking_version=ai-2b.1`, `semantic_available=false` when the lexical path is used. |

No new route was added. `ids` and `rank_ids` are not public query parameters.

## Parameter meaning

Existing parameters keep their meaning.

- `q` is still the shopper's text. The server may normalize it internally. The response does not echo a rewritten query as the shopper's `q`.
- `category`, `brand`, `min_price`, `max_price`, `availability`, `on_sale`, and `attribute[...]` remain hard filters. Prices stay in minor units.
- `sort=relevance` is now honored for a text query by ordering on the lexical rank. It was previously unused on this endpoint, which sorted by newest when the sort was not one of the catalog keys. Clients that omit `sort` still get newest.
- `page` and `per_page` still paginate the filtered published set. `per_page` remains clamped to 1–100 on the API. The storefront asks for its own page size (default 12).

A query-derived price ceiling cannot widen an explicit `max_price`. A query-derived floor cannot lower an explicit `min_price`.

## Response

The catalog response is still `{ data: ProductCard[], meta: LengthAwarePaginator }`. Commercial fields (price, compare-at, stock, brand, category, image, slug) come from the catalog models, not from `product_search_documents`.

`meta.total` is the count of eligible rows inside the candidate pool after publication and hard filters. It is not a fabricated full-catalog count. With the current cap of 200, a query that matches more than 200 products would paginate only that pool. The shared catalog has one published product, so this cap is not visible there. The isolated 25-shirt query reported `meta.total=25` and `meta.last_page=3` at `per_page=10`.

## Compatibility checks in `Ai2c1StorefrontSearchTest`

Isolated sqlite database. Not the shared MySQL catalog.

- `শাড়ি` plus `sort=relevance` returns both published sarees and not the draft. `ai_search_intents` count is unchanged.
- `q=aarong` returns only the published Aarong saree.
- `green saree` returns the green saree and not the red silk saree.
- `under 1000` excludes both sarees. Every returned card has `price.amount_minor <= 100000`.
- `unknown-zz` returns `data: []`.
- `q=shirt&per_page=10&sort=price_asc` has total 25, last page 3, disjoint pages, cheapest shirt first.
- `GET /api/v1/ai/search?q=শাড়ি` stays `semantic_available=false` and includes the published saree slug.
- The catalog route middleware does not contain `throttle:ai`.

`PublicCatalogPaginationTest` and `Ai2aSearchIndexTest` were run with this code. The relevance `CASE` order did not break disjoint catalog pages.
