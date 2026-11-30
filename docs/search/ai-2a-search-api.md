# AI-2A search API

No new public route was added. `GET /api/v1/ai/search` still requires `q` (max 500 characters) and accepts `locale` and `session_token`. The `ai` rate limiter and `semantic_search_enabled` flag are unchanged.

The response envelope is unchanged. Product cards still come from `CatalogGrounding`. They do not include `searchable_text`, cost, or the document hash. `retrieval_driver` stays `mysql_sql` when Meilisearch is off, including when the SQL driver used the document table. `used_catalog_fallback` is true only when the index path produced no published cards and the classic list was used.

Structured filters are the existing catalog filters: category, brand, min and max price in minor units, `on_sale`, availability, `variant_color`, and `variant_size`. They run on the product and variant tables after candidate IDs are chosen. The public catalog controller does not accept an `ids` parameter, so shoppers cannot pass document IDs.

Storefront `/search` still uses `/catalog/products`. That classic list was not switched to the document index. Concierge chat still calls `SemanticSearchService`, so it uses the document path when documents exist.

Candidate IDs are capped at 50 and the public AI result limit stays at most 8. The match is a normalized phrase `LIKE`, not a token-OR. That preserves the previous concierge result for a compare sentence whose cleaned query is `Shirt Shirt`.
