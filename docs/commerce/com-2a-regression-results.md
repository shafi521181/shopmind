# COM-2A regression

These counts are from this checkpoint. No commerce test was added, so the totals match the previous suite, but they were executed again.

Inherited database and frontend URL variables were cleared. Laravel used sqlite `:memory:`.

## Laravel

`php artisan test` in `backend`.

| | Result |
| --- | --- |
| Passed | 286 |
| Skipped | 1 |
| Assertions | 3200 |
| Duration | 142.82 s |
| Exit code | 0 |

The skip is `Cat21AcceptanceTest::test_isolated_mysql_import_scale`.

## Storefront

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.

| Check | Result |
| --- | --- |
| TypeScript | passed |
| ESLint | 0 errors, 3 warnings |
| Vitest | 38 files, 142 tests, 58.45 s |
| Production build | passed |
| Combined exit | 0 |
| Combined wall time | 218.5 s |

## Admin

`npm run lint`, `npm test`, `npm run build` (`tsc -b && vite build`).

| Check | Result |
| --- | --- |
| ESLint | 0 errors, 2 warnings |
| Vitest | 34 files, 131 tests, 49.57 s |
| TypeScript and Vite build | passed, Vite 697 ms |
| Combined exit | 0 |
| Combined wall time | 90.2 s |

`VITE_DEV_API_PROXY` was unset, so this build does not include the isolated proxy.
