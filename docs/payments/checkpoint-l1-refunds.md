# Checkpoint L1 — Refunds & Reconciliation

## Existing path

`RefundService::execute` — eligibility, idempotency key, cap vs order total, COD ledger vs online provider refund.

## Provider support

| Provider | Refund API | Partial | Notes |
|----------|------------|---------|-------|
| sandbox | Simulated | Yes | Labeled sandbox |
| SSLCommerz | `merchantTransIDvalidationAPI` refund params | Yes (provider-side) | Needs `bank_tran_id` from capture payload |
| bKash | Tokenized refund transaction | Yes (up to 10) | Needs `paymentId` + `trxId` |
| COD | Ledger only | Yes | Unchanged |

## Reconciliation

- Staff: `POST /api/v1/staff/payments/attempts/{attempt}/reconcile` → `queryStatus` + apply  
- SSLCommerz success redirect may soft-reconcile; IPN remains source of truth  
- Failed reconciliation stores `reconciliation_error` on attempt payload (admin-visible)

## Rule

Never invent refund success — provider response `posted` only when API reports success/completed/processing as mapped.
