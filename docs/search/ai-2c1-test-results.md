# AI-2C.1 test results

All of these runs are automated. They do not include the shared-catalog browser pass. That pass is in `ai-2c1-browser-acceptance.md`.

## Laravel

`php artisan test` from `backend`. sqlite `:memory:` via `phpunit.xml`. Shared MySQL was not used.

| Result | Count |
| --- | --- |
| Passed | 263 |
| Failed | 0 |
| Assertions | 2787 |
| Duration | 76.88s |
| Exit code | 0 |

The new file is `backend/tests/Feature/Api/V1/Search/Ai2c1StorefrontSearchTest.php` (one test, many assertions). Existing search, catalog, AI, and cart tests were not removed. No parallel timeout and no sequential rerun was required.

Earlier targeted run in this checkpoint, before the full suite: `PublicCatalogPaginationTest`, `Ai2aSearchIndexTest`, and `Ai2c1StorefrontSearchTest` — 15 passed, 175 assertions, 6.51s. STDERR from that run:

- `AI2C1_PERF dataset=28 p50=11.86 p95=14.82 errors=0 candidate_cap=200`
- `AI2A_PERF dataset=40 p50=12.68 p95=19.83 queries=11 errors=0`

## Storefront

| Check | Result |
| --- | --- |
| `tsc --noEmit` | exit 0 |
| ESLint | exit 0, 3 warnings, 0 errors |
| Vitest | 36 files, 134 tests passed, exit 0 |
| `next build` | exit 0 |

Warnings, pre-existing and not from this checkpoint: custom font in `layout.tsx`, `<img>` in `LiveAccount.tsx`, unused `appearance` in `ProductGrid.tsx`.

Focused tests that cover this change: `listing-query.test.ts` (7), `catalog-api.test.ts` (3), `SearchBar.test.tsx` (1). They are included in the 134.

The dev server on port 3000 was stopped only for `next build`, then `npm run dev` was started again.

## Admin

Admin source was not changed. Regression only.

| Check | Result |
| --- | --- |
| `tsc --noEmit` | exit 0 |
| ESLint | exit 0, 2 warnings, 0 errors (`react-refresh/only-export-components` in `AuthContext.tsx` and `UiContext.tsx`) |
| Vitest | 33 files, 129 tests passed, exit 0 |
| `vite build` | exit 0, built in 800ms |

No parallel timeout. A solo rerun was not required.
