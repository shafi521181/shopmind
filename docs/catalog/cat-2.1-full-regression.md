# CAT-2.1 full regression

These are new runs for this checkpoint. CAT-2 counts are not reused.

The first Laravel invocation is not the result. The shell still had `ADMIN_URL`, `FRONTEND_URL`, and `SANCTUM_STATEFUL_DOMAINS` pointed at the isolated ports. That run reported 8 failed, 1 skipped, 277 passed, 3165 assertions, exit 1. The failures were session and CORS checks, including a preflight that no longer allowed `http://127.0.0.1:3000`. Those three variables were removed and the suite was run again. The clean run is below.

## Laravel

Command: `php artisan test`
Configuration: default `phpunit.xml` (sqlite `:memory:`).
`DB_DATABASE` and `DB_CONNECTION` were not set in that process.

- Passed: 285
- Skipped: 1 (`test_isolated_mysql_import_scale`, which runs only under `phpunit.cat21.xml`)
- Failed: 0
- Assertions: 3194
- Duration: 110.38 seconds
- Exit code: 0

The MySQL functional and scale evidence is in the other CAT-2.1 reports. It is not part of this sqlite count.

## Storefront

Commands, in order: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
Process `NEXT_PUBLIC_*` overrides were removed first, so this build did not keep the isolated API address.

- TypeScript: exit 0
- ESLint: 0 errors, 3 warnings (`layout.tsx`, `LiveAccount.tsx`, `ProductGrid.tsx`)
- Vitest: 38 files passed, 142 tests passed
- `next build`: compiled successfully, 45 static pages, exit 0

A temporary browser script under `storefront/e2e` produced a fourth ESLint warning. That script was deleted and ESLint was run again. The 3 warnings above are from that second run.

## Admin

Commands, in order: `npm run lint`, `npm test`, `npm run build` (`tsc -b` and `vite build`).

- TypeScript: included in `npm run build`, exit 0
- ESLint: 0 errors, 2 warnings (`react-refresh/only-export-components`)
- Vitest: 34 files passed, 131 tests passed
- Vite build: built in 517 ms, exit 0

## Result

PASS. No failed tests in the clean runs.
