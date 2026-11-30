# Checkpoint M3 — Products Data Table

## Status: Complete (M3 scope)

Path: `admin/src/features/catalog/ProductDirectoryPage.tsx`

## Features delivered

- Server-side pagination, sorting, search, filters (status tabs, category, brand, stock)
- Slim list DTO via `AdminProductListResource`
- Thumbnail + SKU + stock_available columns
- Authoritative KPIs from `/staff/catalog/products/summary`
- Row selection + floating bulk bar
- Row actions: Edit, Publish/Archive, Delete (wired to existing APIs)
- Bulk Publish/Archive via existing `/staff/catalog/products/bulk` (idempotent job)
- Export CSV of **current page** or selection (client export of loaded rows only)
- URL query persistence (`products_*`)
- Loading skeleton, error + retry

## Not claimed

- Duplicate product action (no backend duplicate endpoint verified for products)
- Full-catalog CSV export without paging
- Client-side column visibility persistence (architecture supports hiding; no prefs store yet)

## Backend

- `ProductQueryService::listForStaff` / `staffSummary`
- `AdminProductController@index` / `@summary`
- Feature coverage: `M3ServerListOptimizationTest`
