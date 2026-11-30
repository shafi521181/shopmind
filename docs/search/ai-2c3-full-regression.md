# AI-2C.3 full regression

Run on 2026-11-21. Counts are from this checkpoint, not from an earlier report.

## Laravel

`php artisan test` from `backend`.

- 266 passed
- 2977 assertions
- 0 failed
- Exit 0
- Duration 245.92s

Search subset `tests/Feature/Api/V1/Search`: 18 passed, 385 assertions, exit 0.

## Storefront

| Check | Result |
| --- | --- |
| `tsc --noEmit` | Exit 0 |
| ESLint | Exit 0. 0 errors, 3 warnings: `layout.tsx` font, `LiveAccount.tsx` img, `ProductGrid.tsx` unused `appearance` |
| Vitest | 38 files, 142 tests passed, exit 0, 53.36s |
| `next build` | Exit 0 |

The three ESLint warnings were already present and were not changed.

## Admin

| Check | Result |
| --- | --- |
| `tsc --noEmit` | Exit 0 |
| ESLint | Exit 0. 0 errors, 2 warnings: `AuthContext.tsx` and `UiContext.tsx` react-refresh exports |
| Vitest, serial, before the sidebar timeout | 127 passed, 2 failed, 129 total. Both failures were 5s timeouts in `Sidebar.test.tsx` |
| Vitest, `Sidebar.test.tsx` alone | 12 passed |
| Vitest, serial, after the 15s sidebar timeout | 33 files, 129 tests passed, exit 0, 91.43s |
| `vite build` | Exit 0, built in 695ms |

The two ESLint warnings were already present and were not changed.
