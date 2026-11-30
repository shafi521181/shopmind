# CAT-1 test results

## Laravel

Full `php vendor/bin/phpunit`: **248 tests, 2591 assertions, 1 failure**.

The failure is `SslCommerzBkashAdapterTest::test_sslcommerz_invalid_verify_sign_rejected`. The sandbox host `sandbox.sslcommerz.com` timed out after 10 seconds and the action returned 500 instead of 401. That test was not changed. It is a network failure, not a catalog failure.

`Cat1IsolatedAcceptanceTest` and `AiCatalogGroundingTest::test_bangla_budget_and_price_range_and_empty_result` passed together: 2 tests, 50 assertions.

## Storefront

TypeScript: pass. ESLint: 0 errors, 3 existing warnings (`layout.tsx` font, `LiveAccount` img, unused `appearance`). Vitest: 35 files, 132 tests, passed. `next build`: pass. Dev server restarted at http://127.0.0.1:3000.

## Admin

TypeScript: pass. ESLint: 0 errors, 2 existing react-refresh warnings. Vitest during the parallel PHPUnit run: 128 passed, 1 timed out (`navigation.test.ts`, 5000 ms). The same file rerun alone: 43 tests passed in 553 ms. Production build: pass.

No catalog test was removed or weakened.
