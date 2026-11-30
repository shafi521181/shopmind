# Checkpoint M6 — Finance & Transactions

## Implemented Read-Only Detail Views

- **Backend (`FinanceReportController`, `FinanceOpsController`, `ReconciliationController`):**
  - Added read-only show/list endpoints:
    - `GET /staff/finance/transactions/{paymentTransaction}` (masks `secret`, `password`, `signature`, `token` keys in `raw_provider_payload`)
    - `GET /staff/finance/settlements/{paymentSettlement}` (with lines)
    - `GET /staff/finance/invoices/{invoice}` (with lines, order, receivable)
    - `GET /staff/finance/refunds/{refund}` (with order, return, payment transaction)
    - `GET /staff/finance/chargebacks/{chargeback}` (with order)
    - `GET /staff/finance/bank-imports/{import}`, `GET /staff/finance/cod-remittances/{remittance}`, `GET /staff/finance/reconciliation-records`
  - Added `q` search + `per_page` on transactions, settlements, invoices, refunds.
- **Admin UI (`GenericFinanceListPage`, `FinancePages`):**
  - Fixed `FinanceReportsPage` export bug (`export_type: "payments"` instead of `report_type`).
  - Added server pagination, search bar, and **View Detail Drawer** (with clickable Order links) across Transactions, Settlements, Invoices, Refunds, Chargebacks, and Reconciliation.
  - No fake refunds or manual payment completion buttons; gateway credentials never exposed.
