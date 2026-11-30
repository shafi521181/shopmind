# AI-2A architecture decision

The catalog remains the source of truth. A search document is a projection of public text. Retrieval returns candidate product IDs. The API hydrates prices, stock, and publication from the catalog before responding.

## Decision

Use one MySQL row per product in `product_search_documents`. Do not add Elasticsearch, OpenSearch, Meilisearch, Redis Search, or a vector database. The existing Meilisearch driver stays optional and disabled.

`SqlCatalogSearchIndex` keeps the public driver name `mysql_sql`. When a normalized query is present and at least one document exists, it looks up candidate IDs with a bound `LIKE` phrase, then calls `listPublished` with those IDs and the existing structured filters. `q` is not applied a second time on `name`/`summary`, so brand and category text in the document can match. `listPublished` still enforces publication, visibility, price, brand, category, sale, availability, and variant filters.

If the document table is empty, the old name/summary `LIKE` path runs. If document lookup returns no IDs, `SemanticSearchService` still uses its existing catalog fallback. A stale document cannot authorize a result because unpublished products fail `published()`.

## Why one row per product

Shoppers see one product card. Variants are options on that card. Prices and stock differ by variant and must not be copied into the document as authority. Variant names and SKUs are included as text so color and SKU queries can find the parent product. The catalog query then checks the live variant.

## Explicitly deferred

Lexical ranking beyond a stable ID cap, embeddings, hybrid fusion, query expansion, typo tolerance, and synonym dictionaries are AI-2B. They can reuse this document, hash, and rebuild path.
