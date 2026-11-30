# AI-2B final report

Checkpoint: hybrid search, multilingual query understanding, and relevance ranking. AI-2C was not started.

## 1. Existing search architecture

AI-2A remains the foundation. One `product_search_documents` row per product. The catalog is still the authority for price, stock, and publication. `GET /api/v1/ai/search` still goes through `SemanticSearchService`. The storefront `/search` page still uses the classic catalog list. Meilisearch stays disabled.

AI-2B adds a lexical plan in front of that index: normalization, intent filters, exact synonym groups, bounded typo correction, and a transparent score. It does not add a second search system.

## 2. Files changed

New:

- `backend/app/Services/Search/SearchSynonymDictionary.php`
- `backend/app/Services/Search/SearchTypoCorrector.php`
- `backend/app/Services/Search/LexicalCandidateRetriever.php`
- `backend/app/Services/Search/DisabledSemanticRetrieval.php`
- `backend/app/Services/Search/SearchEvaluationService.php`
- `backend/tests/Feature/Api/V1/Search/Ai2bSearchQualityTest.php`
- `docs/search/ai-2b-*.md`

Edited:

- `backend/config/shopmind.php` — `search.mode = lexical_enhanced`, `ranking_version = ai-2b.1`, `semantic_enabled = false`. No `.env` change.
- `backend/app/Services/Ai/IntentExtractionService.php` — dictionary words, spec-token masking, `টাকার` price stripping.
- `backend/app/Services/Ai/Support/ShoppingContext.php` — a named category or brand starts a new subject.
- `backend/app/Services/Ai/Search/SqlCatalogSearchIndex.php`
- `backend/app/Services/Ai/Search/CatalogSearchManager.php`
- `backend/app/Services/Ai/SemanticSearchService.php`

`backend/.env` was not edited. The shared product row was not edited.

## 3. Query normalization

PASS for the supported set. Case folding, NFKC, Bangla digits, `৳`, and the existing punctuation rules stay. Spec tokens `12.8V`, `100Ah`, `100Wh`, `128GB`, and `51.2V` are masked before punctuation stripping and restored. `12.8V` is not rewritten to `128V`. `100Ah` is not treated as `100Wh`.

## 4. Structured intent parsing

PASS for the existing filter set. Price, category, brand, color, size, sale, and availability still come from `IntentExtractionService`. `takar` / `moddhe` map onto the existing price pattern. Unrecognized words stay in the query. `dam` and `rong` are not guessed.

The Bangla genitive `৫০০০ টাকার মধ্যে` was leaving `5000` in the keyword string. That hid a published shirt in the CAT-1 test. The currency strip now includes `টাকার`.

## 5. Synonym engine

PASS. Exact groups only, one step, at most six forms. Saree, shirt, mobile, battery, and the three colors have Bangla forms. Battery is not a power bank. Cotton is not every garment. Mobile is not every electronic device.

## 6. Typo tolerance

PASS on the checked dictionary. `sare` → `saree`, `mobail` → `mobile`, `samsng` → `samsung`. Distance is 1 under length 6 and at most 2 from length 6. A correction is used only when one canonical matches. Digit tokens are not corrected. Isolated typo MRR@10 moved from 0.333 to 1.000.

## 7. Lexical retrieval

PASS on the isolated catalog. Phrase match, then token AND with synonym OR, digit tokens exact, pool capped at 50, then `listPublished`. `FULLTEXT` is still not used. `LIKE` on one shared row is not a large-catalog plan.

## 8. Semantic adapter

PASS as a disabled adapter. `DisabledSemanticRetrieval::available()` is false and `search()` returns nothing.

## 9. Genuine embedding availability

BLOCKED. No local embedding runtime was installed or authorized. No model weights were downloaded. The LLM key was not used. No paid embedding API was called. Synonym and typo matches are not semantic similarity.

## 10. Embedding storage decision

NOT IMPLEMENTED. No vector table and no fabricated vectors. A future side table can key `product_id`, model, dimension, version, `content_hash`, and time. MySQL 8.4 in this project has no vector type. A full-table vector scan is not a production plan.

## 11. Hybrid fusion

NOT IMPLEMENTED. There is no semantic candidate list, so reciprocal rank fusion is not applied. The response does not say `hybrid`.

## 12. Ranking policy

PASS for the lexical policy. Scores are phrase, title, protected digit tokens, synonym, and typo, then `product_id` ascending. Price, popularity, sales, and customer history are not features. `ranking_version` is `ai-2b.1`.

## 13. Hard-filter correctness

PASS on the isolated set: `filter_violations = 0`. On the shared catalog, `under 2500` returns the saree (public price ৳2,250). `under 2200` returns nothing. A high score cannot keep a product over an explicit maximum.

## 14. Catalog grounding

PASS. Candidates are rechecked with `listPublished` and `CatalogGrounding`. Draft and archived fixtures did not leak (`unsafe = 0`). Shared product `updated_at` stayed `2026-11-20 19:16:01`. Reserved stock stayed 0. On-hand stayed 100.

## 15. API compatibility

PASS. `GET /api/v1/ai/search` keeps `q`, `locale`, and `session_token`. Added fields: `retrieval_mode`, `ranking_version`, `semantic_available`, `result_count`. `semantic_available` is false. Mode is `lexical_enhanced` or `lexical_fallback`. `throttle:ai` remains.

## 16. AI Concierge compatibility

PASS. `Only black` after `Show shirts under 3000 taka` keeps the budget and drops the other shirts. `live_model_called` is false. A later `সবুজ শাড়ি` is a new subject and does not keep the shirt budget. In the browser, that Bangla message returned the published saree at ৳2,250 and the panel said a live model was not called.

## 17. Evaluation dataset size

80 isolated products, including 1 draft and 1 archived. Not inserted into shared MySQL.

## 18. Query judgment set size

60 labeled queries. Labels are fixture attributes, not the ranker's output. 5 queries are expected to return nothing.

## 19. Precision@5

0.756 lexical enhanced. 0.691 phrase baseline.

## 20. Recall@10

0.884 lexical enhanced. Baseline recall was not stored separately.

## 21. MRR@10

0.964 lexical enhanced. 0.800 phrase baseline.

## 22. NDCG@10

0.969 lexical enhanced. Binary gain. Baseline NDCG was not stored separately.

## 23. Per-language quality

| Language | MRR@10 |
| --- | --- |
| English | 0.969 |
| Bangla (4 queries) | 0.875 |
| Banglish (3 queries) | 1.000 |

`ব্যাটারি` placed the labeled battery at rank 2 (MRR 0.5). That is a rank miss, not a publication leak. Zero-result rate is 0.083, which is the five intentional no-match queries.

## 24. Performance results

On the 80-product SQLite run inside the passing suite: p50 12.18 ms, p95 26.10 ms, 19 SQL queries in the heaviest sample, 0 errors, candidate cap 50. An earlier run on a busy machine reached p95 108.95 ms. This is not a production latency or scale result. Shared MySQL still has 1 product.

## 25. Security results

PASS for the checks that were run. Bound `LIKE` parameters. A quote-injection query returned 0 products. Queries over 500 characters stay on the existing 422 validator. Token planner cap is 6. Unpublished rows did not leak. Embeddings and API keys were not called. A live rate-limit flood was NOT TESTED. The route still has `throttle:ai`.

## 26. Laravel test results

PASS. `php artisan test`: 262 passed, 2712 assertions, 39.06s, exit 0. One earlier run failed CAT-1 before the `টাকার` fix. The passing suite includes that fix and the new concierge subject assertion.

## 27. Storefront test results

Typecheck passed. ESLint 0 errors and 3 existing warnings. Vitest 132 passed. `next build` exit 0. Storefront source was not changed. `/search` still does not use the synonym index: `saree` shows the product, `শাড়ি` and `aarong` on that page do not. The brand page, category page, and concierge do resolve those.

## 28. Admin test results

PASS on the solo rerun. `tsc` clean, ESLint 0 errors and 2 existing warnings, Vitest 129 passed, production build exit 0. The earlier 2 timeouts happened while other suites were running and were not repeated alone. Admin source was not changed.

## 29. Browser acceptance

PASS for the one published product.

- `/search?q=saree` showed the card at ৳2,250, compare ৳2,500, in stock.
- Product page showed Cyan at ৳2,300 and Green at ৳2,250, SKUs unchanged.
- Green was added to the bag and removed. Bag returned to 0. Reserved stayed 0.
- `/brands/aarong` and `/categories/saree` showed the product.
- `/search?q=zzzz-no-such-product` showed no invented results.
- Concierge `সবুজ শাড়ি` returned that product. Live model was not called.
- A Next.js hydration warning in `SiteHeader` / `IconButton` opened the dev overlay. It is outside this checkpoint. The production build does not show that overlay.

Multi-product browser ranking is BLOCKED. The shared catalog has one product. Ranking evidence is the isolated fixture.

## 30. Remaining limitations

- No embeddings and no hybrid fusion.
- Bangla `ব্যাটারি` is rank 2 on the fixture.
- Storefront `/search` is still classic text match.
- `LIKE` candidate lookup is not a large-catalog design.
- `FULLTEXT` is not used.
- No admin synonym editor.
- Public launch blockers from COM-1.1 are unchanged.

## 31. AI-2B acceptance recommendation

PASS for lexical retrieval, synonym expansion, typo tolerance, hard filters, catalog grounding, and API compatibility on the isolated tests and the single shared product.

NOT IMPLEMENTED for genuine semantic retrieval and hybrid fusion.

Do not describe this checkpoint as completed hybrid semantic search.

## 32. AI-2C readiness recommendation

A later checkpoint can reuse the dictionary, the disabled semantic adapter, and `semantic_available`. Do not build autocomplete on a claim that semantic search exists. See `ai-2b-ai2c-readiness.md`.

## 33. Public launch readiness

NOT READY. Live model calls are not authorized. Embeddings are not available. The shared catalog has one product. Production scale was not tested. COM-1.1 blockers remain.
