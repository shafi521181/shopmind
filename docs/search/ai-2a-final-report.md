# AI-2A final report

1. Existing search architecture: keyword `LIKE` on name and summary, AI search through `SemanticSearchService`, optional disabled Meilisearch. Documented in `ai-2a-architecture-audit.md`.
2. Search indexing design: one MySQL document per product, candidate IDs, catalog revalidation. PASS as implemented.
3. Database schema: `product_search_documents` added. Shared migration ran. No product rows were edited.
4. Search document builder: `ProductSearchDocumentBuilder`. PASS in isolated tests.
5. Indexed fields: title, summary, description, brand, categories, public attributes, active variant names and SKUs. Cost and stock are excluded.
6. Multilingual normalization: Unicode, case, Bangla digits, `৳` / `টাকা`, and the `শাড়ি` lexicon alias. Not semantic understanding.
7. Publication filtering: index eligibility plus `listPublished` on every read. Stale draft row rejected. PASS in tests.
8. Index synchronization: observer plus after-commit retry job. Inventory updates do not reindex.
9. Rebuild command: `search:reindex-products` and `search:status`. Shared rebuild wrote 1 document and left the product timestamp unchanged.
10. Search API integration: existing `GET /api/v1/ai/search`. Driver name remains `mysql_sql`. No new customer route.
11. Structured filters: existing catalog filters applied after candidate IDs. PASS in the quality test.
12. Index observability: `search:status`. Shared counts were 1 eligible, 1 indexed, 0 missing, 0 stale, 0 failed jobs, rebuild 150 ms.
13. Query performance: isolated 40-product p50 18.13 ms, p95 21.58 ms, 9 queries, 0 errors. Shared `EXPLAIN` was a one-row table scan. Not a scalability claim.
14. Index consistency tests: 11 isolated tests PASS. Multi-process races were NOT TESTED.
15. Search quality baseline: lexical queries PASS on fixtures. `comfortable cotton clothing` correctly returns nothing.
16. Security: draft leak, injection-shaped query, length cap, result cap, and cost exclusion PASS in the ways recorded in `ai-2a-publication-security.md`. Live rate-limit flood NOT TESTED.
17. AI Concierge: fresh API sessions returned the shared saree for budget, sale, and Bangla budget queries with `live_model_called=false`. Shirt and unknown queries returned nothing. Same-session browser follow-up after a shirt query inherited old filters and returned nothing. That is existing session context.
18. Laravel regression: 259 passed, 2666 assertions, 0 failed.
19. Storefront regression: typecheck PASS, lint 0 errors and 3 warnings, Vitest 132 PASS, production build PASS. No storefront code changed.
20. Admin regression: typecheck PASS, lint 0 errors and 2 warnings, Vitest 129 PASS, production build PASS. No admin code changed.
21. Browser acceptance: `/search?q=saree` showed the published saree. Unknown query showed no products. PDP showed 7 images, Cyan at ৳2,300 and Green at ৳2,250. Green was added to the bag at ৳2,250 and then removed. Bag returned to 0. Reserved stock stayed 0.
22. Files changed: search migration, model, builder, normalizer, indexer, job, observer, two Artisan commands, provider registration, SQL search index, catalog `ids` filter, `শাড়ি` lexicon alias, isolated test, and these docs.
23. Remaining limitations: phrase `LIKE` is not Bangla semantic search, not typo tolerant, and not ranked. Intent cleanup can drop model numbers before retrieval. Storefront catalog search does not read the document table. One shared product is not a ranking set. Concurrent writers were not proven with two sessions.
24. AI-2A acceptance: PASS for the indexing foundation, isolated tests, and shared read-only verification. Production NOT TESTED.
25. AI-2B readiness: proposal only. Do not call an embedding provider yet. PASS as a written handoff, not as an implementation.
26. Public launch readiness: NOT READY. Live LLM and embeddings stay off. Existing launch blockers are unchanged.

## Verification levels

| Area | Code | Automated | Isolated QA | Shared dev | Production |
| --- | --- | --- | --- | --- | --- |
| Document schema and builder | PASS | PASS | PASS | PASS | NOT TESTED |
| Publication safety | PASS | PASS | PASS | PASS for the one published product | NOT TESTED |
| Rebuild | PASS | PASS | PASS | PASS, product row unchanged | NOT TESTED |
| Search API | PASS | PASS | PASS | PASS | NOT TESTED |
| Concierge | PASS | PASS | PASS | PASS on fresh sessions | NOT TESTED |
| Storefront and admin builds | unchanged | PASS | n/a | browser PASS | NOT TESTED |
