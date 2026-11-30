# COM-1.1 admin and storefront tests

## Laravel

See `com-1-1-laravel-regression.md`. 217 passed, 2258 assertions, 0 skipped. PHPStan/Pint: NOT TESTED.

## Storefront

- `tsc --noEmit`: exit 0
- Vitest: 34 files, 123 tests passed
- ESLint: exit 0, 3 warnings, 0 errors. Pre-existing: `layout.tsx` custom font, unused `appearance`. The third warning is the live account image. Not introduced as a product failure
- `next build`: exit 0

## Admin

- `npm run build` (`tsc -b` plus Vite): exit 0, built in 830 ms. This run includes the related-product search change
- Vitest after that display-only change: 33 files, 129 tests passed, 13.67s
- ESLint after the fix: 0 errors, 2 warnings. The two warnings are the existing fast-refresh exports in `AuthContext.tsx` and `UiContext.tsx`

## Fix

`admin/src/features/catalog/product-editor/AdvancedSection.tsx` no longer calls `setMatches([])` inside the effect when the query is shorter than 2 characters. Visible options are derived as an empty list until the debounced query is long enough. This clears `react-hooks/set-state-in-effect` without changing the search request (`GET /staff/catalog/products`, debounce 300 ms, minimum 2 characters).

No failing test was suppressed.
