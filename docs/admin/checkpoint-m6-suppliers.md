# Checkpoint M6 — Suppliers

## Justification & Minimal Additive Schema

M1 flagged missing supplier administration despite `suppliers` and `purchase_orders` tables already existing. Added minimal fields (`contact_name`, `address`, `payment_terms`, `internal_notes` on `suppliers`) and `product_supplier` pivot (`supplier_id`, `product_variant_id`, `supplier_sku`, `unit_cost_amount_minor`, `lead_time_days`, `is_preferred`) without inventing a new procurement ledger.

## Implemented & Verified

- **Backend (`SupplierController` + `SupplierService`):**
  - `GET /staff/inventory/suppliers` (server-paginated, search `q`, `status` filter, `withCount('purchaseOrders', 'variants')`)
  - `GET /staff/inventory/suppliers/{supplier}` (profile + linked variants + recent POs)
  - `POST / PATCH` create/update with audit logging
  - `PUT /staff/inventory/suppliers/{supplier}/variants` (`variants` validated with `['present', 'array']` so clearing or linking variants works cleanly)
- **Admin UI (`SuppliersPage` at `/commerce/inventory/suppliers`):** Server table, create bar, View/Edit Drawer with contact/address/terms/notes and variant association editor.
