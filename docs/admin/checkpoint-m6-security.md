# Checkpoint M6 — Security & Auditability

## Hardened Controls

- **Payment Override RBAC:** `AdminOrderController::updatePaymentStatus` enforces `finance.manage` (`StaffRole::Support` blocked with `403`). Cancelled orders cannot be marked `paid`; unpaid orders cannot be marked `refunded`.
- **Return IDOR Guard:** `ReturnController::show` verifies customer ownership (`404` if another customer's return).
- **CRM Isolation:** `CustomerCrmController` checks `$user->isCustomer()` (`404` if staff user ID supplied); `AdminCustomerListResource` masks sensitive user fields; suspending a customer invalidates active sessions (`bumpSessionVersion`).
- **Finance Payload Masking:** `FinanceReportController::maskTransaction()` strips `secret`, `password`, `signature`, `token` keys from `raw_provider_payload`; `finance.*` routes remain strictly isolated from `Support`.
- **Catalog & Inventory Integrity:** Deleting categories/brands/attributes with active references is blocked (`422`); inventory mutations strictly flow through transactional services with row locks and audit events.
- **Audit Logging:** Order notes, customer status/notes/addresses/exports, category/brand bulk visibility, inventory balance exports, supplier CRUD/variant sync, and coupon create/update/toggle/approve all emit `AuditLogger` records.
