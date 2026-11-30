# AI-2C.1 final report

Checkpoint: unified storefront search with the AI-2B lexical pipeline. AI-2C.2 and AI-2C.3 were not started.

Labels: PASS, FAIL, BLOCKED, NOT TESTED. "Automated" is PHPUnit or Vitest. "Isolated QA" is the sqlite fixture. "Shared browser" is the Cursor IDE browser against the one published product. "Production" was not deployed.

## 1. Existing search mismatch root cause

PASS. Storefront `/search` called `GET /api/v1/catalog/products`, and that endpoint's public `q` filter was `LIKE` on `products.name` and `products.summary` only. Brand and the Bangla saree synonym live in the AI-2B index and lexicon, which the concierge already used. `saree` hit the name. `শাড়ি` and `aarong` did not.

## 2. Selected integration architecture

PASS. Approach A. `ProductQueryService::preparePublicSearch` runs AI-2B retrieval inside the existing public listing when `q` is set and the document table has rows. No new endpoint. Ranking stays on the backend. Approach B (new URL) and approach C (storefront calling `/api/v1/ai/search`) were rejected. See `ai-2c1-unified-search-design.md`.

## 3. Backend services reused

PASS. `IntentExtractionService::parse` (no intent insert), `LexicalCandidateRetriever`, `ProductQueryService::listPublished` and `facets`, and the existing published scope. `SemanticSearchService` is unchanged for the concierge.

## 4. API endpoints changed

PASS. No route added. `GET /api/v1/catalog/products` and `GET /api/v1/catalog/facets` use the shared retrieval when `q` is present. `GET /api/v1/ai/search` keeps its contract, `throttle:ai`, `lexical_enhanced`, `ai-2b.1`, and `semantic_available=false`.

## 5. Storefront files changed

PASS. `storefront/src/services/live/catalog-api.ts` sends `sort=relevance` only when the listing has text. Tests: `catalog-api.test.ts`, `listing-query.test.ts`, new `SearchBar.test.tsx`. The search page, cards, and header markup were not redesigned.

## 6. Header search behavior

PASS. Automated: Bangla trim and `encodeURIComponent`, whitespace submit goes to `/search`. Shared browser: icon submit of `শাড়ি` and `Aarong saree` landed on encoded URLs and showed the saree. No autocomplete.

## 7. Bangla / English / Banglish results

PASS on the supported set. Shared browser and live API: `saree`, `শাড়ি`, `aarong`, `green saree` return the published saree. Isolated: `শাড়ি` returns both published sarees, not the draft. Banglish price phrasing stays in the existing intent parser. Embeddings are not claimed.

## 8. Filter preservation

PASS. Explicit filters stay. Query price bounds only tighten. Isolated `under 1000` excluded the ৳2,250 and ৳4,500 sarees. Shared `under 2200` returned total 0. Shared `under 2500` returned the saree. `green saree` excluded the isolated red silk saree.

## 9. Sorting behavior

PASS. Relevance uses the lexical rank, then `products.id`. Price sorts use `default_price_amount_minor`. Isolated price ascending put the cheapest shirt first. No popularity signal was added. Storefront relevance without `q` still requests newest.

## 10. Pagination correctness

PASS for the tested sets. Isolated shirt search: total 25, last page 3, page size 10, pages disjoint. Shared catalog total is 1, and the search page showed one card and no pager. The public candidate cap is 200. Totals are the eligible rows inside that cap, not a made-up catalog count. Queries that match more than 200 products are not proven here.

## 11. Product card compatibility

PASS. Shared card used catalog price ৳2,250, compare ৳2,500, brand Aarong, in stock, and the real slug. PDP cyan ৳2,300 and green ৳2,250 matched the variants. No review stars or invented discounts were added.

## 12. Publication security

PASS. Isolated draft saree was excluded. Shared product was not edited: `updated_at` 2026-11-20 19:16:01, 1 published product, 1 document, reserved 0, on hand 100 after the cart was emptied.

## 13. AI Concierge compatibility

PASS for the API contract. Live `GET /api/v1/ai/search?q=শাড়ি`: `lexical_enhanced`, `ai-2b.1`, `semantic_available=false`, `is_sandbox=true`, one product. Catalog search does not write intent rows and does not use `throttle:ai`. The concierge chat UI was NOT TESTED end to end in this browser pass. Session, rate limit, and grounding behavior remain covered by the existing AI suite, which passed in the full PHPUnit run.

## 14. URL navigation behavior

PASS. Direct URLs, header submit, refresh of `/search?q=saree`, back from cart to the PDP, and forward to `/cart` kept a stable query. Bangla stayed percent-encoded. No redirect loop was observed.

## 15. Empty, error, and fallback behavior

PASS. `unknown-product` and `unknown-zz` return no cards and do not invent any. While MySQL was down, `/search` showed "We couldn’t search the catalog right now" rather than an empty success. That outage is an environment failure, not a search miss.

## 16. Performance results

PASS as a measurement, not as a scale claim. Isolated 28 products, 20 requests, p50 11.86 ms, p95 14.82 ms, errors 0, cap 200. SQL count was NOT MEASURED on that loop. Shared one-product samples were 46–223 ms for catalog search and 523 ms for the AI search call. See `ai-2c1-performance.md`.

## 17. Isolated multi-product QA

PASS. Fixture only, sqlite, not shared MySQL. Sarees, shirts, two brands, draft product, Bangla, brand, color, price, pagination, price sort, empty query intent count, AI search flag, and catalog middleware. Electronics, batteries, sale, and availability were not re-seeded in this new test. Those cases remain in the AI-2B suite, which is part of the 263 PHPUnit tests.

## 18. Laravel tests

PASS. 263 passed, 2787 assertions, 76.88s, exit 0.

## 19. Storefront tests

PASS. tsc exit 0. ESLint 0 errors, 3 warnings. Vitest 134 passed. Production build exit 0.

## 20. Admin tests

PASS. Source unchanged. tsc exit 0. ESLint 0 errors, 2 warnings. Vitest 129 passed. Production build exit 0.

## 21. Browser acceptance

PASS on the shared one-product catalog, with a limit: the browser was the Cursor IDE browser, which injects `data-cursor-ref`. A hydration warning was that attribute on a breadcrumb link, not a search data bug. A clean headless Chrome without IDE attributes was NOT TESTED. Queries, header submit, PDP variants, add, remove, back, forward, and refresh behaved as recorded in `ai-2c1-browser-acceptance.md`.

## 22. Responsive QA

PASS for overflow. Measured client widths 320, 375, 390, 430, 753 (requested 768), 1009 (requested 1024), and 1425 (requested 1440). `scrollWidth` matched `clientWidth` at each. Header search is hidden below `md` and the 44×44 Open search button opens a focused overlay input. The existing fixed bag pill overlaps the listing "Clear Search" control at 375 and 390 when that control is in the lower-right. It did not overlap at 430. Details in `ai-2c1-responsive-qa.md`.

## 23. Remaining limitations

- Semantic retrieval is NOT IMPLEMENTED. `semantic_available` is false. No hybrid fusion.
- Public lexical candidates are capped at 200. AI search candidates stay capped at 50. Pagination totals are honest only inside that cap.
- Shared catalog has one published product, so browser ranking across many products was NOT TESTED.
- Clean headless Chrome without IDE-injected attributes was NOT TESTED.
- SQL query count for the storefront search loop was NOT MEASURED.
- Autocomplete is not built. That is AI-2C.2.
- Public launch blockers from earlier checkpoints (debug, cookie, payments, courier, Redis) were not changed and are still open.
- Windows `php artisan serve` cannot fork workers. A down database blocks the single worker.

## 24. AI-2C.1 acceptance recommendation

PASS for this checkpoint. Storefront text search, header navigation, and the AI search API now use the same AI-2B lexical retrieval, with catalog publication and prices still authoritative. Do not treat this as production search scale.

## 25. AI-2C.2 readiness recommendation

PASS to start as a separate checkpoint. The header already submits a single encoded query and has no suggestion UI. Autocomplete should call a backend suggestion source. It should not add a second synonym list in Next.js. Do not start it inside this checkpoint.

## 26. Public launch readiness

NOT READY. One published product, lexical-only retrieval, a 200-candidate page cap, semantic search absent, and the earlier commerce launch blockers are unchanged. This checkpoint did not deploy.
