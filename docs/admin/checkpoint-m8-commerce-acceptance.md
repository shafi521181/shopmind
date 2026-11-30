# Checkpoint M8 — Commerce Acceptance

## Defects Found & Fixed During M8 Regression Audit
1. **`AdminOrderController::updatePaymentStatus` RBAC Gap (CRITICAL)**: `Support` (holding `orders.manage` without `finance.manage`) received `200` on `POST /staff/orders/{orderNumber}/payment-status`. Added explicit `finance.manage` permission check (`403` when absent).
2. **`AdminOrderController::packingSlip`, `addNote`, & `OrderResource::notes` Missing (HIGH)**: Restored both methods and eager-loaded `notes.author` on `show()`, resolving M6 packing slip and internal order notes persistence.
3. **`PromotionController::updateCoupon`, `toggleCoupon`, `bulkCouponStatus` Missing (HIGH)**: Restored all three methods wired in `routes/api.php` delegating to `CouponAdminService`.
4. **`BrandService` Duplicate Name Check (MEDIUM)**: Added case-insensitive `LOWER(name)` uniqueness guard on brand create/update (`422 brand_duplicate_name`).
5. **`inventory.ts` Duplicate `listSuppliers` Export (CRITICAL)**: Removed duplicate declarations causing `Uncaught SyntaxError` in Vite dev across `/commerce/inventory/*` and restored `exportBalances`, `lookupVariants`, `listAdjustments`, `createGoodsReceipt`, and `deliverShipment` / `getPackingSlip` / `addOrderNote` / `getCodOrder` / `reconcilePaymentAttempt` / `registerShipment` / `syncShipmentTracking` in `orders.ts`.

## Verified Commerce Domains (168/168 Laravel Tests + Browser)
- **Orders & Fulfillment**: `M6CommerceOperationsTest`, `FulfillmentFlowTest`, `CartCheckoutOrderTest` — allocate → pick → pack → dispatch → deliver, cancelled-order payment guard (`422`), internal notes, packing slip, returns/refunds.
- **Customers CRM**: Directory search/filters/export, Customer 360 addresses/notes/tags/suspend/orders, staff-ID guard (`404`), valid `marketing_email` consent enforcement (`CrmOmnichannelTest`, `M6CommerceOperationsTest`).
- **Categories, Brands & Attributes**: Full CRUD, hierarchy cycle prevention, product-reference delete guards (`422`), attribute groups, bulk visibility.
- **Inventory & Suppliers**: Concurrency-safe row locks, warehouse CRUD, stock balances CSV export, adjustments + `inventory.approve` maker-checker, movements, PO/GRN, supplier variant sync (`ProcurementAndStockTest`, `InventoryConcurrencyTest`).
- **Promotions & Finance**: Campaign/coupon CRUD, eligibility & stacking validation, bulk status, read-only Finance transaction/settlement/invoice/refund/reconciliation drawers with secret masking (`FinanceAnalyticsPhase22Test`).
- *Database hygiene*: Zero fake paid orders were inserted into the live dev database; all order/payment flows ran in isolated `RefreshDatabase` SQLite test runs.
