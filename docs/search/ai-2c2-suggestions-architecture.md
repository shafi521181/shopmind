# AI-2C.2 suggestion architecture

One public read endpoint. No second search engine.

`CatalogSuggestionService` calls the existing pieces:

- `IntentExtractionService::parse` for the keyword, with no `AiSearchIntent` insert.
- `LexicalCandidateRetriever::search` for product ids. Ranking stays AI-2B.
- `SearchSynonymDictionary::completions` for query text.
- Active brand and category rows that have at least one published, search-visible product.

When intent drops a keyword because it is only the matched category or brand name, the service searches that catalog name. That is why `শাড়ি` still returns the published saree: parse maps it to the Saree category and then removes the redundant keyword.

Product ids are rechecked with `Product::published()` and `search_visibility` null or true. Draft and archived products are dropped. Scores and search documents are not returned.

Limits: 4 query completions, 5 products, 3 brands, 3 categories. Lexical retrieval for a suggestion asks for 6 hits, then the published recheck caps the card list at 5. The catalog candidate cap of 200 is unchanged and is not claimed as full-catalog coverage.

The storefront hook waits 300ms, aborts the previous request, and ignores an aborted response so an older reply cannot replace a newer one.
