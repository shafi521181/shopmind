# AI-1E final report

Date: 21 Nov 2026. No deploy, no commit, no reseed, no edit of `backend/.env`, no OpenAI call, and no publication of products in MySQL.

## 1. Initial database state

MySQL `shopmind ai`: 0 products, 0 variants, 0 categories, 0 brands, 0 media, 0 inventory balances, 0 orders, 0 users, 0 settings. One guest AI session existed from AI-1D. A timing probe added one more guest session. Tokens are not recorded here.

## 2. Why the published catalog was empty

The tables are empty. `scopePublished` is not hiding rows. This matches the AI-1D public total of 0. Historical COM-1.1 orders are not in this database. They were not restored. `shopmind_p1_perf` has 50,000 products and was not used.

## 3. QA fixture strategy

No approval was available to publish or insert into the shared database, so nothing was inserted there. Coverage is sqlite `RefreshDatabase` in `Ai1eIsolatedCatalogAcceptanceTest`. Those rows are labeled test fixtures.

## 4. Products used

Shared environment: none. Isolated fixtures: QA-1E Shirt Under 2000 (QA-1E-BLK-S, QA-1E-BLK-M, QA-1E-INACTIVE), QA-1E Sale Shirt (QA-1E-SALE), QA-1E Silk Shirt (QA-1E-SILK), QA-1E Sold Out Shirt (QA-1E-OOS), QA-1E Lamp (QA-1E-LAMP), QA-1E Draft Shirt (QA-1E-DRAFT). Sqlite ids are per run and are not MySQL ids.

## 5. Catalog API

Shared: PASS for the empty contract. 20 calls returned 200 and total 0. Missing slug returned 404. Isolated: PASS for published versus draft, price, compare-at, category, brand, sale, and pagination.

## 6. AI shopping queries

Shared: one guest prompt, zero products, `live_model_called` false. Isolated: budget, Bangla lexicon, black size M, sale, available, category, and no-match behaved as the keyword parser is written. A natural-language compare does not extract two product names and returns no invented products. `POST /api/v1/ai/compare` with the two fixture ids returns both.

## 7. Product and variant accuracy

Isolated PASS against the fixtures. Shared BLOCKED. No live shirt, variant, or price was available to compare with MySQL.

## 8. Image loading

Isolated PASS: the API URL is `Storage::disk('public')->url()`, which is `APP_URL/storage` and is currently port 8000. The storefront rewrites `/storage/` to port 8001. Shared image loading was NOT TESTED because there is no media. No port-8000 fetch appeared in the dev log for the Chrome homepage and checkout.

## 9. Add to cart

Isolated PASS for add, quantity update, and remove of QA-1E-BLK-M. Draft add is now 422 `product_unavailable`. Inactive variant is 422. Unknown id is 422 validation. Zero-stock active variant still adds; checkout remains the stock gate. Shared add is BLOCKED.

## 10. Guest session

Shared API: session create 201 sandbox. Chrome opened and Escape-closed the panel in a clean profile. Refresh restoration of a new transcript was NOT TESTED.

## 11. Customer login and logout

BLOCKED in the shared browser. The users table is empty and no account was created.

## 12. Cross-customer isolation

PASS in existing sqlite tests: other customer `ai_session_forbidden`, staff session user id null, customer cannot use a guest token. Not repeated in two browsers.

## 13. Rate limit

PASS in sqlite when the limit is set to 2: the third create is 429. The storefront cooldown test still passes. A live 429 was not provoked.

## 14. Normal browser hydration

PASS for the empty homepage in headless Chrome 157. Zero `data-cursor-ref` nodes. No hydration console line and no runtime exception. Populated-catalog hydration is NOT TESTED.

## 15. Responsive layout

PASS for no horizontal overflow at 320, 375, 390, 430, 768, 1024, and 1440 on the homepage, with the launcher present. Escape closed the panel. Checkout uses `CheckoutShell` and did not show the concierge. Cart-drawer overlap was NOT TESTED.

## 16. Production configuration

`APP_DEBUG=true`. `APP_URL` and the public disk URL use port 8000. Cache, session, and queue use the database. Redis extension is not loaded. AI stays sandbox and unauthorized. Sanctum cookie is still shared. Details: `docs/ai/ai-1e-configuration-audit.md`.

## 17. Laravel tests

`php vendor/bin/phpunit`: 247 tests, 2553 assertions, OK. Includes the new isolated acceptance test and the existing cart test.

## 18. Storefront

TypeScript pass. ESLint 0 errors, 3 existing warnings. Vitest 35 files, 132 tests, passed. `next build` pass. Dev server restarted at http://127.0.0.1:3000.

## 19. Admin

TypeScript pass. ESLint 0 errors, 2 existing warnings. Vitest 33 files, 129 tests, passed. Production build pass.

## 20. Performance

Empty-catalog GET p50 124 ms, p95 381 ms, error rate 0, n=20. One chat 598 ms with catalog_ms 116. One session create 765 ms. One cart GET 323 ms. HTTP 429 count 0. Not a performance-improvement claim.

## 21. Bugs fixed

Cart add of a non-public product now returns `product_unavailable`. No other application defect was confirmed. The empty catalog was not filled. `APP_URL` was not rewritten in code.

## 22. Remaining blockers

Empty published catalog, unauthorized live model, `APP_DEBUG`, `APP_URL` on port 8000, shared Sanctum cookie, missing customer-browser session proof, and the COM-1.1 finance, remittance, courier, and gateway items. Register: `docs/ai/ai-1e-production-blockers.md`.

## 23. AI-1E acceptance

Accept AI-1E as a local acceptance checkpoint with shared catalog browser acceptance BLOCKED. Isolated catalog, concierge, cart, and session tests passed. Empty-catalog Chrome hydration and the seven widths passed. Do not treat the sqlite fixtures as live merchandise.

## 24. AI-2 Semantic Search

Not started. The keyword parser and SQL catalog index are in place. A semantic index would still have nothing published to index in this database, and live model calls remain unauthorized. AI-2 should wait until a published catalog exists or an approved fixture database is chosen.

## 25. Public launch

Not ready.

## Shared versus isolated

| Check | Shared MySQL / browser | Isolated sqlite |
| --- | --- | --- |
| Published discovery | BLOCKED, total 0 | PASS |
| Prices, variants, sale, category, brand | BLOCKED | PASS |
| Images | NOT TESTED, no media | PASS that the URL source is APP_URL |
| Concierge prompts | One no-match PASS | PASS for the scripted prompts |
| Add to cart | BLOCKED | PASS |
| Customer login | BLOCKED | PASS for API ownership |
| Hydration | PASS empty homepage, normal Chrome | Not a browser proof |
| Live model | BLOCKED, and correctly false | false |
