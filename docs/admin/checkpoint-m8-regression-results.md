# Checkpoint M8 — Complete Automated Regression Results

All automated suites below were executed **after all final M8 fixes** (`EnsureAccountIsActive`, `BrandService`, `CmsMediaLibraryService`, `AdminOrderController`, `OrderResource`, `PromotionController`, `ProductEditorPage`, `Modal`, `Drawer`, ESLint cleanup, and Admin service modules).

| Check | Command | Directory | Result | Count / Details | Duration | Exit Code |
|---|---|---|---|---|---:|---:|
| Laravel Full Suite | `php artisan test` | `backend/` | **PASS** | **168 passed** (1,461 assertions), 0 failed, 0 skipped | 26.48s | `0` |
| PHP Syntax Lint | `php -l` across `app,tests,database,routes` | `backend/` | **PASS** | 0 syntax errors across entire codebase | 44.22s | `0` |
| Admin ESLint | `npm run lint` | `admin/` | **PASS** | **0 errors**, 2 `react-refresh` warnings | ~140s | `0` |
| Admin TS + Prod Build | `npm run build` (`tsc -b && vite build`) | `admin/` | **PASS** | Entry chunk `278.52 kB` (gzip `82.34 kB`), 0 warnings | ~46s (combined) | `0` |
| Admin Vitest | `npm test` | `admin/` | **PASS** | **25 test files, 33 tests passed** | 9.44s | `0` |
| Storefront TypeScript | `npx tsc --noEmit` | `storefront/` | **PASS** | 0 errors | 28.49s | `0` |
| Storefront Prod Build | `npm run build` (`next build`) | `storefront/` | **PASS** | 45/45 static/SSG routes + SSR routes built cleanly; shared JS `103 kB` | 621.52s | `0` |
| Storefront Vitest | `npm test -- --run` | `storefront/` | **PASS** | **26 test files, 64 tests passed** | 12.51s | `0` |
| Strict Config Scan | `php infrastructure/scripts/validate-production-config.php --strict` | root | **FAIL (Expected)** | Local dev env: 11 OK, 1 WARN, 6 FAIL (fixture flags + missing `CMS_REVALIDATE_SECRET`) | 29.79s | `1` |
