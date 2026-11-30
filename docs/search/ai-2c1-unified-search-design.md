# AI-2C.1 unified search design

## Selected flow

```
Storefront /search
        |
GET /api/v1/catalog/products?q=...
        |
ProductQueryService::preparePublicSearch
        |
IntentExtractionService::parse   (no AiSearchIntent row)
        |
LexicalCandidateRetriever        (AI-2B, cap 200)
        |
published() + search_visibility + explicit filters
        |
catalog hydration and existing product-card JSON

AI Concierge / GET /api/v1/ai/search
        |
SemanticSearchService (unchanged adapter)
        |
same LexicalCandidateRetriever   (AI path cap stays 50)
        |
existing AI grounding and response contract
```

Ranking stays on the backend. The storefront does not implement synonyms, typos, or scores.

## Approach chosen

A. Reuse AI-2B inside the existing public catalog listing when `q` is present and `product_search_documents` has rows.

Rejected:

- B. A new storefront search endpoint. The listing contract already has pagination, sort, filters, and facets. A second URL would duplicate that.
- C. Pointing the storefront at `GET /api/v1/ai/search`. That response is an AI payload (`products`, `retrieval_mode`, session-adjacent fields), it is rate-limited with `throttle:ai`, and it does not paginate the catalog the way the listing page does.

## Retrieval rules

`preparePublicSearch`:

1. Empty `q`, or an empty document table: leave filters unchanged. Name/summary `LIKE` remains the fallback so a missing index does not blank the shop.
2. `IntentExtractionService::parse` reads the query. It does not insert `ai_search_intents`. Catalog page views must not create concierge intent rows.
3. Query price bounds tighten explicit bounds: `max_price` is the minimum of the two ceilings, `min_price` is the maximum of the two floors. Explicit UI filters are not replaced. Category, brand, sale, availability, color, and size from the query are filled only when the request did not set them.
4. A price-only query with no leftover keyword drops `q` and lists the published catalog under those hard filters.
5. Otherwise `LexicalCandidateRetriever::search($keyword, catalog_candidate_limit)` runs. Default cap is 200 (`shopmind.ai.search.catalog_candidate_limit`).
6. Hits replace `q` with `ids` and `rank_ids` in that score order. `ids` is internal. The public controller does not accept an `ids` query parameter.
7. No lexical hits: `q` becomes the normalized keyword so the classic name/summary `LIKE` still runs.
8. `listPublished` still applies `published()` and `search_visibility`. A document id for a draft or archived product cannot be returned.
9. Facets call the same preparation, then drop `rank_ids`, so counts use the same candidate set without forcing rank order.

## Sort

`sort=relevance` with `rank_ids` orders by a `CASE products.id WHEN ... THEN index` and then `products.id`. Other sorts ignore rank and use catalog columns (`default_price_amount_minor`, `name`, `published_at`, `is_featured`), then `products.id` descending. Price sort does not use index prices.

## What did not change

- No new endpoint.
- No Meilisearch enablement.
- No embeddings, no fusion, no live model calls.
- AI search response shape, `throttle:ai`, and the concierge session rules.
- `Env::disablePutenv()` and `backend/.env`.
- Storefront layout, cards, and header markup. The only storefront request change is sending `sort=relevance` when the listing query has text. Relevance with no text still sends `newest`.
