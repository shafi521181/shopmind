# AI-2C.1 architecture audit

Checkpoint: unify storefront search with the AI-2B lexical pipeline. This audit was done before the integration change.

## Status

| Area | Status | Evidence |
| --- | --- | --- |
| Storefront `/search` route | IMPLEMENTED | `storefront/src/app/(storefront)/search/page.tsx` renders `AiSearchResultsDesignView` from `loadProductListing(parseListingQuery)`. |
| Header search | IMPLEMENTED | `SearchBar` trims, `encodeURIComponent`s, and `router.push`es `/search?q=...`. Empty input goes to `/search`. No autocomplete. |
| Catalog listing API | IMPLEMENTED | `GET /api/v1/catalog/products` and `GET /api/v1/catalog/facets`. Public. No `throttle:ai`. |
| AI search API | IMPLEMENTED | `GET /api/v1/ai/search` through `SemanticSearchService`. `throttle:ai` stays on the `ai` route group. |
| AI-2B retrieval | IMPLEMENTED | `LexicalCandidateRetriever` over `product_search_documents`. Mode `lexical_enhanced`. Ranking `ai-2b.1`. `semantic_available` false. |
| Public `q` filter before this checkpoint | BROKEN for brand and Bangla | `ProductQueryService::applyFilters` matched only `products.name` and `products.summary` with `LIKE`. |
| Product cards, sort, pagination UI | IMPLEMENTED | Existing storefront listing. Not redesigned. |
| Semantic embeddings / hybrid fusion | MISSING | Still not implemented. Not part of AI-2C.1. |
| Autocomplete | MISSING | Belongs to AI-2C.2. Not added. |

## Root cause of the mismatch

The storefront and the concierge did not share a retrieval path.

- `/search` called `loadProductListing` → `liveSearchProducts` → `GET /api/v1/catalog/products`.
- With a text query, that endpoint applied `LIKE` on `products.name` and `products.summary` only.
- Brand, category, SKU, and `product_search_documents` were not in that public `q` clause.
- Synonym and Bangla lexicon lived in `IntentExtractionService` and were used by `GET /api/v1/ai/search`, not by the public listing.
- Staff catalog search does look at name, slug, SKU, barcode, category, and brand. That path is authenticated and was not the storefront path.

So on the one published product, "Pistachio Printed and Appliqued Cotton Saree" (brand Aarong):

- `saree` matched the product name.
- `শাড়ি` did not, because the name is English and the public `LIKE` clause does not apply the saree synonym.
- `aarong` did not, because the brand is not in the name or summary.

The concierge already matched those queries through AI-2B. The storefront did not.

## What was not a separate search engine

There was no second ranking implementation in Next.js. The mismatch was the catalog query filter, not a client-side synonym table.
