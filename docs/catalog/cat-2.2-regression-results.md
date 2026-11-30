# CAT-2.2 regression

These counts are from this checkpoint. They are not the CAT-2.1 numbers.

Inherited `DB_*`, `QUEUE_CONNECTION`, `SANCTUM_STATEFUL_DOMAINS`, `ADMIN_URL`, `FRONTEND_URL`, `NEXT_PUBLIC_*`, and `VITE_*` variables were removed in each test process. Laravel used sqlite `:memory:` from `phpunit.xml`. The storefront and admin builds were not pointed at port 8012.

## Laravel

Command: `php artisan test` in `backend`.

The suite was run once after the import progress changes and again after `process()` was taught to restore variant and failed counters. The second run is the result for the tree as it stands.

| | Result |
| --- | --- |
| Passed | 286 |
| Skipped | 1 |
| Assertions | 3200 |
| Duration | 114.71 s |
| Exit code | 0 |

The skip is `Cat21AcceptanceTest::test_isolated_mysql_import_scale`. It runs only under `phpunit.cat21.xml` against `shopmind_cat21`.

The first run, before the counter restore, was 286 passed, 1 skipped, 3200 assertions, 123.33 s, exit 0. The new oversized-workbook test is included in both.

## Storefront

Command sequence in `storefront`: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

| Check | Result |
| --- | --- |
| TypeScript | passed |
| ESLint | 0 errors, 3 warnings |
| Vitest | 38 files, 142 tests passed, 30.70 s |
| `next build` | passed, 45 static pages |
| Combined exit code | 0 |
| Combined wall time | 178.6 s |

Warnings: `no-page-custom-font` in `src/app/layout.tsx`, `no-img-element` in `LiveAccount.tsx`, unused `appearance` in `ProductGrid.tsx`.

## Admin

Command sequence in `admin`: `npm run lint`, `npm test`, `npm run build`.

| Check | Result |
| --- | --- |
| ESLint | 0 errors, 2 warnings |
| Vitest | 34 files, 131 tests passed, 69.69 s |
| Vite build | passed in 780 ms |
| Combined exit code | 0 |
| Combined wall time | 184.5 s |

Warnings: `react-refresh/only-export-components` in `AuthContext.tsx` and `UiContext.tsx`. `VITE_DEV_API_PROXY` was unset, so the production build does not include the isolated proxy.
