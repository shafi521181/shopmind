# CAT-2 regression results

Run on 21 November 2026 from this checkpoint. Previous checkpoint counts were not reused.

## Laravel

`php artisan test` in `backend`

- 278 passed
- 3,078 assertions
- 118.30s
- Exit 0

`CatalogTransferTest` is included: 12 tests, 101 assertions. Search, cart, and AI suites in the same run passed. The candidate-cap test still returned 50, 200, and 200.

## Storefront

- `tsc --noEmit`: exit 0
- ESLint: 0 errors, 3 warnings (`layout.tsx` font, `LiveAccount` img, unused `appearance` in `ProductGrid`)
- Vitest: 142 passed, 38 files, exit 0
- `next build`: exit 0

## Admin

- `tsc --noEmit`: exit 0
- ESLint: 0 errors, 2 warnings (`AuthContext` and `UiContext` react-refresh exports)
- Vitest: 131 passed, 34 files, 47.84s, exit 0
- `vite build`: exit 0 in 638ms

The two new admin tests are `CatalogTransferPanel.test.tsx`. jsdom logs “Not implemented: navigation” when the download helper clicks an anchor. The file still passed.
