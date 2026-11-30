# Checkpoint M3 — Orders & Customers

## Orders — Complete (M3 scope)

Path: `admin/src/features/orders/OrderDirectoryPage.tsx`

- Server page/sort/search/filter (status, payment, fulfillment, date range)
- Slim `AdminOrderListResource` (no items/timeline graphs)
- KPIs from `/staff/orders/summary` (placed / delivered / cancelled)
- Detail navigation only for row/bulk open — **no unsafe bulk status changes**
- Mobile card list + desktop DataTable

## Customers — Complete (M3 scope)

Path: `admin/src/features/crm/CustomerDirectoryPage.tsx`

- Server page/sort/search
- Lifecycle + registration date filters
- KPIs from `/staff/crm/customers/summary`
- Open 360 only (RBAC via `crm.view` / `crm.manage` on mutations elsewhere)
- No phone search (field not on profile)

## Preserved

- Order lifecycle and payment mutation endpoints unchanged
- CRM consent gates for marketing remain outside this directory
