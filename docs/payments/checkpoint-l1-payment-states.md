# Checkpoint L1 — Payment States

## Attempt statuses (`PaymentAttemptStatus`)

| Value | Meaning | Terminal |
|-------|---------|----------|
| `initiated` | Attempt row created | No |
| `requires_action` | Customer must complete gateway UI | No |
| `pending` | Waiting provider confirmation | No |
| `authorized` | Auth hold (if provider supports) | Soft |
| `succeeded` | Captured (DB value; enum case Captured) | Yes |
| `failed` | Hard failure / mismatch / expiry | Yes |
| `cancelled` | Customer cancelled | Yes |
| `unknown` | Ambiguous → triggers `queryStatus` | No |

## Order payment statuses (`PaymentStatus`)

`pending` → `authorized` → `paid` → `partially_refunded` / `refunded`  
Failures/cancels map order `payment_status` to `failed`.

## Legal transitions enforced

- Captured + duplicate capture → no-op (idempotent)  
- Amount/currency mismatch on capture → forced `failed` (no paid)  
- Unknown → provider query before applying  
- Frontend cannot PATCH attempt status  
- Staff payment-status updates remain separate admin tooling (RBAC)

## Fulfillment

Only `succeeded`/`paid` paths unlock paid order status for fulfillment readiness. Duplicate IPNs do not double-fulfill (transaction idempotency keys).
