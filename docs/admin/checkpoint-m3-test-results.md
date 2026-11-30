# Checkpoint M3 — Test Results

Executed locally **2026-11-17 / 2026-11-18** session.

## Laravel

```
php artisan test --filter=M3ServerListOptimizationTest
```

**Result: 4 passed (32 assertions)**

Coverage:

- Products pagination, search (SKU), status/brand/category filters, slim payload keys, summary
- Orders pagination, search, status filter, slim payload (no items), summary
- Customers pagination/sort/search, summary
- `per_page` clamp to 100 + unknown sort fallback

Migration applied: `2026_11_18_000001_add_m3_list_sort_indexes` (DONE)

## Admin (Vitest)

```
vitest run src/lib/paginator.test.ts
             src/features/catalog/ProductDirectoryPage.test.tsx
             src/features/crm/CustomerDirectoryPage.test.tsx
```

**Result: 4 passed**

## TypeScript / build

```
tsc -b && vite build
```

**Result: success** — `dist/assets/index-DuYJA7BV.js` 692.89 kB (gzip 174.20 kB)

## Not executed / not claimed

- Full Laravel suite beyond M3 filter
- Browser Playwright/Cypress table E2E (no harness run this checkpoint)
- Load-test p50/p95 HTTP with large synthetic catalogs
- Production deploy (forbidden)
