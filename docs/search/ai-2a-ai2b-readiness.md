# AI-2A readiness for AI-2B

AI-2B is not implemented. No embedding provider was called and no vector database was added.

## Reuse from AI-2A

- `product_search_documents` as the lexical projection and the place a future embedding version can record `content_hash`.
- `ProductSearchDocumentBuilder` as the text that would be embedded. Do not embed cost, stock, or private notes.
- `content_hash` and `source_updated_at` to skip unchanged products and reject older jobs.
- `search:reindex-products` as the batch path. An embedding step would be a later job, still after commit and still idempotent.
- Catalog revalidation in `listPublished` and `CatalogGrounding`. Similarity must not override publication, price, or stock.
- The quality set, including the known unsupported paraphrase `comfortable cotton clothing`.

## Proposed AI-2B work, not built

1. Choose an embedding model that supports English and Bangla. Record its name and dimension. Do not call it until a checkpoint authorizes the provider.
2. Store vectors outside the authority tables. A vector column or side table can hang off `product_id`. MySQL remains the price and publication authority.
3. Hybrid retrieval: lexical phrase candidates plus nearest vectors, then a single catalog hydration query.
4. Keep the current phrase path as the fallback when the embedding index is empty or stale.
5. Add a labeled evaluation set before claiming recall. The current 10 queries are a lexical baseline only.
6. Typo tolerance, synonyms, and query expansion need their own dictionaries and tests. Normalization must stay reversible and must not translate arbitrary Bangla.

## Not ready

Public launch, paid LLM calls, and embedding calls remain unauthorized.
