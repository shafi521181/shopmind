# AI-2A architecture audit

Audit date: 2026-11-21. Shared catalog at audit time: 1 published product, 0 drafts, 0 archived, 1 category, 1 brand. The product is the existing Pistachio Printed and Appliqued Cotton Saree. It was not recreated.

## Capability matrix

| Capability | State | Evidence |
| --- | --- | --- |
| Keyword search | IMPLEMENTED | `ProductQueryService` matches `name` and `summary` with `LIKE`. |
| AI natural-language search | IMPLEMENTED | `GET /api/v1/ai/search` and concierge chat use `SemanticSearchService`. |
| Searchable catalog fields | PARTIAL | Public list searches name and summary. Description, brand, category, SKU, and variant names were not in that `LIKE`. |
| Query normalization | PARTIAL | `IntentExtractionService` folds Bangla digits, `৳`, and a small shopping lexicon. It is not a general normalizer. |
| Publication filter | IMPLEMENTED | `published()` requires status `published`, `published_at` set, and `published_at <= now()`. `search_visibility` false is excluded. |
| Structured filters | IMPLEMENTED | Category, brand, price, sale, availability, variant color, and variant size already run on the catalog query. |
| Meilisearch | PARTIAL | Optional and config-gated. It is not the live path. It was not enabled. |
| Search document projection | MISSING | No `product_search_documents` table or builder existed. |
| FULLTEXT index | MISSING | Catalog migrations have no `FULLTEXT` index. |
| Index sync on catalog edits | MISSING | Product saves did not project a search document. |
| Rebuild command | MISSING | No product reindex command existed. |
| Embeddings / vector search | MISSING | Out of scope. Not added. |

## Current request path

`SemanticSearchService` extracts filters, asks `CatalogSearchManager` for hits, then `CatalogGrounding` loads published products. If that set is empty, it falls back to `ProductQueryService::listPublished`. Meilisearch is used only when enabled and a host is set. Otherwise `SqlCatalogSearchIndex` calls the published catalog list.

Prices, stock, and publication stay on the catalog tables. The public card source remains `mysql_catalog`.

## What was not duplicated

The Meilisearch driver, intent parser, grounding cards, cart, checkout, and inventory reservation were left in place. AI-2A adds a MySQL projection behind the existing SQL search driver.
