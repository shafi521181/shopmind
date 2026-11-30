# AI-2C.2 test results

## Laravel

`php artisan test` from `backend`:

- 265 passed
- 2961 assertions
- 223.72s
- exit 0

Baseline before this checkpoint was 263 tests and 2787 assertions. The two new tests are in `tests/Feature/Api/V1/Search/Ai2c2SearchSuggestionTest.php`.

Covered there: empty query, English prefix, Bangla, Banglish `sari`, typo `sarey`, product, brand, category, query completion, dedupe and the 5-product cap, draft exclusion, SQL-like input, 81-character 422, route throttle, AI search `semantic_available` false, rate-limit 429 on the 121st request, and the isolated timing sample.

## Storefront

- `tsc --noEmit`: exit 0
- ESLint: exit 0, 0 errors, 3 existing warnings (font in `layout.tsx`, `img` in `LiveAccount.tsx`, unused `appearance` in `ProductGrid.tsx`)
- Vitest: 38 files, 141 passed, exit 0
- `next build`: exit 0

Baseline Vitest was 134. The new tests are `SearchBar.test.tsx` (kept), `SearchBar.suggestions.test.tsx` (6), and `SearchOverlay.test.tsx` (1).

## Admin

Admin source was not changed.

- `tsc --noEmit`: exit 0
- ESLint: exit 0, 0 errors, 2 existing `react-refresh/only-export-components` warnings
- `vite build`: exit 0

Vitest, full suite while Laravel and storefront checks were also running: 4 failed, 125 passed, 129 total. Failures were 5s timeouts and two queries that did not find an element under that load.

Vitest again, alone: 4 failed, 125 passed. The failures were different tests, all `Test timed out in 5000ms`. The tests that failed in the first run passed in this run.

Those four files, one at a time, after the machine was free:

- `m7-operations.test.tsx`: 4 passed
- `navigation.test.ts`: 43 passed, including the route-ownership test in 495ms
- `Sidebar.test.tsx`: 12 passed
- `attributes.test.tsx`: 8 passed

Every admin test that timed out passed when its file was not sharing the machine. No admin assertion failed on its own.
