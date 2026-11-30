# Checkpoint M6 — Commerce Architecture

## Scope

Enterprise Commerce Operations across Orders, Fulfillment, Customers, Categories, Brands, Attributes & Groups, Inventory & Warehouses, Suppliers, Promotions/Coupons, and Read-Only Finance Details. **M7+ not started. Not deployed.**

## Design Principles

- **M2 Design System:** Page headers, status badges, action menus, confirmation dialogs, drawers, loading/error/empty states.
- **M3 Server Tables:** Extended `useServerTable` + `DataTable` server mode to Categories, Attributes, Inventory Stock, Movements, Suppliers, Campaigns, Coupons, and searchable Finance lists.
- **Additive Schema (`2026_11_18_150000_add_m6_commerce_operations_fields`):** Added `order_notes`, `customer_notes`, `attribute_groups`, `product_supplier`, and additive SEO/contact/metadata columns on `categories`, `brands`, `attributes`, `warehouses`, and `suppliers`.
- **Domain Authority Preserved:** Inventory updates go exclusively through `MovementLedger` / `AdjustmentService` / `ReservationService`; payment overrides require `finance.manage` and cannot mark cancelled orders paid; Finance details remain read-only with secret key masking.
