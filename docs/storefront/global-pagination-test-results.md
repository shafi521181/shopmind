# Global Pagination — Test Results (§16–§18)

Run on 2026-11-19, Windows, Node 24, PHP/Laravel with MySQL 8.4 (dev database, no `migrate:fresh`).

## Automated

| Suite | Command | Result |
|---|---|---|
| Storefront unit/component (all) | `cd storefront && npx vitest run` | **111 / 111 passed** (31 files) |
| — pagination-related subset | `npx vitest run src/lib/pagination-utils.test.ts src/components/pagination/HybridPagination.test.tsx src/services/catalog.test.ts src/services/live/catalog-api.test.ts src/lib/listing-query.test.ts` | 47 / 47 passed |
| Storefront lint | `npm run lint` | 0 errors (2 pre-existing warnings in `help/faq/page.tsx`, `app/layout.tsx`) |
| Storefront types | `npx tsc --noEmit` | 0 errors |
| Storefront build | `npm run build` | Succeeded |
| Pagination E2E | `npx playwright test e2e/pagination.spec.ts` | **20 / 20 passed** (10 tests × desktop Chromium + 390 px mobile) |
| Smoke + accessibility E2E | `npx playwright test e2e/smoke.spec.ts e2e/accessibility.spec.ts` | 55 / 58 passed; 3 failures on routes outside this phase (below) |
| Backend | `cd backend && php artisan test` | **196 / 196 passed** (2,018 assertions), incl. 3 new pagination tests |

### Unit/component coverage (§17)

`pagination-utils.test.ts` (20): totals 0, 8, 12, 13, 24, 25, 128 → page counts and visibility;
ellipsis layouts `1 2 3 … 11`, `1 … 4 5 6 … 11`, `1 … 9 10 11`; progress; next-page count
(final partial page); `mergeUniqueById`; `parsePageParam`; `buildPageHref` (drops `page=1`, keeps
filters); Laravel `meta` adapter.

`HybridPagination.test.tsx` (14): hidden at 0/8/12, shown at 13; `aria-current`; links keep
filters; numbered replace + `pushState(?page=2)`; Back/Forward restore; previous request aborted;
Load More appends without URL change (progress 18.75 % at 24/128); final partial page then hidden;
dedupe of overlapping IDs; stale append dropped after a filter change; error + Retry.

### Playwright (`e2e/pagination.spec.ts`, production `next start`, fixture catalog)

1. `/shop` with 12 products: no nav, no Load More.
2. `/shop?pageSize=5`: page 2 replaces (disjoint), Load More appends 2 (7 total, URL unchanged, button gone), Back restores page 1 items.
3. Previous/Next disabled at the ends (`aria-disabled` span), navigable between.
4. Keyboard: focus "Page 3" + Enter navigates.
5. Sort change on page 2 → `page` dropped, `pageSize` kept, page 1 current.
6. axe (WCAG 2.2 AA) on the nav and progress bar: no serious/critical violations.
7. Deep link `page=6` of 12 renders `Previous 1 … 5 6 7 … 12 Next`, no horizontal overflow.
8. Generic category scoped total (3) + Load More to completion.
9. `/search` page 2 → new query resets page; scoped total 2 hides pagination.
10. Deals (1) and audio-tech (4) scoped totals.

### Pre-existing E2E failures (not caused by this phase)

All mobile project, axe, on files this phase did not modify:
- `/products/sony-wh-1000xm5`: `scrollable-region-focusable` (`.overflow-x-auto.pb-4`).
- `/cart`: `button-name` (icon buttons in the cart line actions).
- `/contact`: `scrollable-region-focusable` (`.overflow-x-auto`).

## Browser acceptance (Cursor browser, `next dev`)

Fixture mode (12 products) and live mode (`NEXT_PUBLIC_USE_CATALOG_FIXTURES=false`, 17 products).

| Check | Result |
|---|---|
| `/shop` live: "Showing 12 of 17 curated pieces", bar 70.59 %, pages `1 2`, "Load Next 5 Pieces" | ✅ |
| Live Load More: one request `page=2&per_page=12`, 17 unique, button hidden, bar 100 % | ✅ |
| Live page 1 vs page 2: 12 + 5, 0 overlap, toolbar "Showing 13–17 of 17" | ✅ |
| Live `/categories/fashion-silks`: 12 of 13, "Load Next 1 Piece" → 13 of 13 | ✅ |
| Live `/deals` 2, `/search?q=qa` 3, `/categories/audio-tech` 1 → pagination hidden | ✅ |
| Fixture `/shop?pageSize=5`: page 2 click → URL `?pageSize=5&page=2`, listing scrolled into view | ✅ |
| Load More from page 2 → 7 unique, "Loading…" busy state, then hidden; URL unchanged | ✅ |
| `history.back()` / `history.forward()` restore pages 1 / 2 without reload | ✅ |
| Sort `price_asc` on page 2 → `?sort=price_asc&pageSize=5`, page 1, ascending prices | ✅ |
| Brand filter from page 2 → scoped total 4, pagination hidden, toolbar "Showing 1–4 of 4" | ✅ |
| `/search` page 2 → hero search "silk" → page reset, total 2, no stale items | ✅ |
| `/categories/audio-tech?pageSize=3`: Next → 1 item, Previous → 3, Load More → 4/4 | ✅ |
| `/categories/home-living?pageSize=2&page=99` → last page content, page 2 current | ✅ |
| Next.js dev overlay issues on every route | 0 |
| Widths 360 / 390 / 768 / 1280 / 1440 / 1920 at worst-case `1 … 5 6 7 … 12` | No horizontal overflow; nav on one row (36–40 px) |

Screenshots: desktop fixture (`Showing 1 of 12`, `1 2 3 … 12`), 360 px (`1 … 5 6 7 … 12`, icon-only
Previous/Next), desktop live (`Showing 12 of 17`, `1 2`, "Load Next 5 Pieces").

### Not verified

- Keyboard in the Cursor browser: the embedded view had no OS focus, so key events did not reach
  the page. Keyboard behaviour is covered by Playwright test 4 instead.
- Screen-reader announcement was checked structurally (`aria-live="polite"` status text) only.

## Manual re-check

```bash
cd backend && php artisan serve --port=8000
cd storefront && npm run dev            # fixtures (12 products)
# open http://127.0.0.1:3000/shop?pageSize=5 → "Showing 5 of 12", pages 1 2 3, "Load Next 5 Pieces"
# live data: set NEXT_PUBLIC_USE_CATALOG_FIXTURES=false, restart, open /shop → "Showing 12 of 17"
```
