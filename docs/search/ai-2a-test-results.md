# AI-2A test results

## Isolated search tests

`tests/Feature/Api/V1/Search/Ai2aSearchIndexTest.php`: 11 tests, PASS, included in the full suite below.

Covered: published indexed, draft excluded, archived excluded, title, description, brand, category, and variant updates, unpublish removes the document, delete and restore, duplicate sync, idempotent rebuild, dry run writes nothing, stale draft row rejected, out-of-order job skipped, failed job retried without a second row, Unicode and Bangla digits, mixed currency tokens, result cap, long query 422, quality queries, and the 40-product timing sample.

Multi-process concurrent updates were not executed. The row lock and stale-job skip were tested sequentially.

## Full Laravel suite

`php artisan test` on 2026-11-21: 259 passed, 2666 assertions, 0 failed, 26.88 seconds.

`SslCommerzBkashAdapterTest` passed in this run. The earlier CAT-1 sandbox timeout was not changed and was not reproduced here. Payment code was not modified.

AI, catalog, and cart suites called out by the checkpoint passed inside this run, including `Ai1eIsolatedCatalogAcceptanceTest`, `AiCatalogGroundingTest`, `AiIntelligenceTest`, `CartCheckoutOrderTest`, and `Cat1IsolatedAcceptanceTest`.

## Storefront

No storefront source was changed.

| Check | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS, 0 errors, 3 existing warnings |
| `npm test` | 35 files, 132 tests, PASS |
| `npm run build` | PASS. Next.js 15.5.29 compiled and generated 45 pages. |

## Admin

No admin source was changed.

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | PASS |
| `npm run lint` | PASS, 0 errors, 2 existing react-refresh warnings |
| `npm test` | 33 files, 129 tests, PASS |
| `npm run build` | PASS, built in 757 ms |
