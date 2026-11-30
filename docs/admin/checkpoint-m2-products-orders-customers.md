# Checkpoint M2 — Products / Orders / Customers UI

Business logic unchanged — visual system applied as reference implementations.

## Products (`/commerce/catalog/products`)

| Change | Notes |
|--------|-------|
| Page header + primary Add | Preserved export/refresh |
| Source-labeled KPIs | Loaded-view counts only |
| TabNavigation status pills | All / Published / Drafts / Archived |
| Row selection + BulkActionBar | Export / Edit info / Delete (single) |
| ActionMenu | Edit / Publish|Archive / Delete |
| Stock column placeholder | Points to Inventory module (no invented stock) |
| Client pagination copy | “Showing X–Y of Z (client page · M3…)” |

Browser: 13 products, checkboxes, bulk bar after select — verified.

## Orders (`/commerce/orders`)

| Change | Notes |
|--------|-------|
| KPI strip from loaded rows | Honest empty when 0 orders |
| SearchInput + filters | Same API params |
| ActionMenu View/fulfill | |
| Selectable + Open bulk | Single selection |
| Mobile cards preserved | |

## Customers (`/customers`)

| Change | Notes |
|--------|-------|
| Title “Customers” | Enterprise naming |
| Avatar initials + ActionMenu | View 360 |
| Loaded KPIs | Active/VIP/Lead among loaded |
| Selectable + Open 360 bulk | |

## Explicitly not done (later phases)

- Server-side pagination (M3)
- Complete product editor (M4)
- Rolling other ~100 screens onto DS (incremental after M2)
