# AI-2B search pipeline

```text
query
  -> IntentExtractionService
  -> LexicalCandidateRetriever
  -> DisabledSemanticRetrieval (returns nothing)
  -> ProductQueryService::listPublished
  -> score order, capped
  -> CatalogGrounding
```

`shopmind.ai.search.mode` defaults to `lexical_enhanced`. `semantic_enabled` is false in config and is not read from `.env`. No embedding call is made.

`lexical` mode keeps phrase lookup only. `lexical_enhanced` adds exact synonym forms and one unambiguous typo correction, then requires every planned token to appear in the document. A repeated single token such as the concierge compare leftover `shirt shirt` is not expanded into a broad `shirt` search.

Semantic candidates are not fused. The response field `semantic_available` is false. Fallback to the classic catalog list still runs when the enhanced lookup returns no published products, and that path is labeled `lexical_fallback`.
