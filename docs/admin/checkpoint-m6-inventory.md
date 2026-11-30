# Checkpoint M6 — Inventory & Warehouses

## Implemented & Verified

- **Stock Balances (`BalanceController` + `InventoryBalanceResource` + `StockViewsPage`):**
  - Resource now exposes `warehouse` (`id, code, name`), `variant` (`id, sku, name, product`), and computed `available` (`on_hand - reserved`).
  - Server-side table with SKU/product search, warehouse filter, `stock_status` (`in_stock`, `low_stock`, `out_of_stock`), reorder threshold editor, and audited CSV export (`GET /staff/inventory/balances/export`).
- **Variant Lookup:** Added `GET /staff/inventory/variants/lookup?q=...` so operational forms no longer force blind numeric ID entry.
- **Warehouses (`WarehouseController` + `WarehousesPage`):** Added `address` and `phone` columns, `GET /warehouses/{warehouse}`, and View/Edit Drawer (name, status, division, district, address, phone, `is_default`).
- **Movements & Adjustments:** `MovementsPage` upgraded to `useServerTable` with ref/SKU/reason search and warehouse/type filters. `AdjustmentsPage` adds `GET /staff/inventory/adjustments` history table, inline `inventory.approve` approve/reject buttons, and variant lookup selector. Added `index` routes for reservations and transfers.
- **Source of Truth:** All stock deltas continue to flow strictly through `MovementLedger` / `AdjustmentService` / `ReservationService`.
