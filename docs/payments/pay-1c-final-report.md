# PAY-1C — Payment Failure Recovery & Reconciliation

**Date:** 2026-11-22  
**Mode:** Harden recovery/reconcile only (no gateway rebuild; no real merchant calls; no `.env` / shared MySQL / deploy / commit)  
**Verdict:** **PASS WITH BLOCKERS** — recovery + bounded reconciliation **PASS** (mocked); real provider reconcile E2E **BLOCKED**  
**Public launch:** **NOT READY**

---

## 1. Payment state audit

| Attempt / order state | Capture path | Inventory |
| --- | --- | --- |
| `pending` / `initiated` / `requires_action` / `unknown` | Unpaid; reconcile may query | **Held** (not released) |
| `paid` / attempt `captured` | IPN+validate / execute+query / sandbox complete / staff reconcile | Consumed on fulfillment path (unchanged) |
| `failed` / `cancelled` / EXPIRED IPN | Attempt terminal; order `failed`; retry resets order → `pending` | **Still held** until cancel/TTL |
| `refunded` / partial | Existing refund accounting | Unchanged |
| COD | Separate CodService | Unchanged |

Browser redirects never alone mark paid. SSL success/fail/cancel soft-call `reconcileUnknown` (provider `queryStatus`); capture still requires authoritative IPN/validate or query outcome.

---

## 2. Recovery / reconciliation changes

1. **Open-attempt reuse** — `initiateOnline` locks order; reuses recent open attempt (same provider, redirect present) within `open_attempt_reuse_minutes` to reduce parallel sessions / double-charge risk.  
2. **Failed → retry** — Failed order payment status resets to `pending` when a new attempt is created (no new order).  
3. **`reconcileUnknown`** — Skips terminal attempts; stamps `last_reconcile_at`; leaves unpaid on pending/unknown; applies capture/fail via `applyProviderOutcome` with **provider-reported amount/currency** when present (mismatch → fail, no capture).  
4. **`PaymentReconciliationService` + `payments:reconcile-pending`** — Bounded batch (age, stale days, limit, min interval); skips unconfigured providers; scheduled every five minutes when enabled.  
5. **SSL browser returns** — Soft provider query only; IPN+validate remain authoritative for SSLCommerz.  
6. **Expired IPN** — Fails attempt; stock reservation retained.  
7. COD / refund accounting — **unchanged**.

Config keys (`.env.example` only; no live `.env` edit): `PAYMENT_RECONCILE_*`, `PAYMENT_OPEN_ATTEMPT_REUSE_MINUTES`.

---

## 3. Files changed

| File | Role |
| --- | --- |
| `backend/app/Services/Payments/PaymentService.php` | Reuse open attempt; retry reset; hardened `reconcileUnknown` |
| `backend/app/Services/Payments/PaymentReconciliationService.php` | Bounded batch reconcile |
| `backend/app/Console/Commands/ReconcilePendingPaymentsCommand.php` | Artisan entry |
| `backend/routes/console.php` | Schedule `payments:reconcile-pending` |
| `backend/app/Http/Controllers/Api/V1/Payments/PaymentCallbackController.php` | Soft reconcile on SSL returns |
| `backend/config/shopmind.php` | `payments.reconcile` block |
| `backend/.env.example` | Reconcile env keys (docs only) |
| `backend/tests/Feature/Api/V1/Payments/PaymentFailureRecoveryReconciliationTest.php` | Focused recovery tests |
| `docs/payments/pay-1c-final-report.md` | This report |

---

## 4. Tests executed

| Suite | Result | Exit |
| --- | --- | --- |
| `PaymentFailureRecoveryReconciliationTest` | 5 passed (54 assertions) | **0** |
| `PaymentCodShippingReturnTest` + `SslCommerzBkashAdapterTest` + `StorefrontOnlinePaymentFlowTest` | 16 passed (150 assertions) | **0** |

No real HTTP to SSLCommerz/bKash merchant hosts. No shared MySQL mutations outside RefreshDatabase test DB.

Coverage: duplicate IPN idempotency; open-attempt reuse + post-fail retry without new order; unknown → paid via sandbox `queryStatus`; batch command; EXPIRED IPN without stock release; guest 401 + staff reconcile; amount mismatch retained in adapter suite.

---

## 5. Security findings

| Finding | Status |
| --- | --- |
| Duplicate IPN / concurrent capture | Mitigated — webhook event + txn idempotency + `lockForUpdate` |
| Browser redirect as paid | Mitigated — soft query only; SSL still IPN+validate |
| Amount/currency mismatch | Mitigated on capture + reconcile when provider reports amount/currency |
| Guest ownership | Mitigated — bad `guest_access_token` → 401 |
| Uncertain payment stock release | Mitigated — fail/unknown/expire keep active reservations |
| Unconfigured provider in batch | Skip (no invented API) |
| Real merchant reconcile E2E | **BLOCKED** — no authorized credentials |
| bKash create `mode` 0001 vs docs 0011 | **UNVERIFIED** (unchanged; no mode flip) |

---

## 6. Remaining blockers

| Blocker | Class |
| --- | --- |
| Authorized SSLCommerz/bKash sandbox credentials for live `queryStatus` / IPN E2E | **REAL SANDBOX BLOCKED** |
| Public HTTPS callback/IPN reachability | Ops |
| bKash `mode` merchant confirmation | **UNVERIFIED** |
| Live `*_SANDBOX=false` | **LIVE BLOCKED** |
| Admin Payment Settings UI | Out of scope (PAY-1C) |
| Public launch | **NOT READY** |

Provider reconciliation APIs used only where already implemented (`sandbox`, `sslcommerz` `queryByTranId`, `bkash` `queryPayment`). No invented provider behavior. If a future driver lacks `queryStatus`, batch skips that provider — treat as **BLOCKED** for that driver until documented query exists.

---

## STOP

PAY-1C complete. Recovery/reconcile hardened under mocks. Real sandbox/live remain blocked. Public launch: **NOT READY**.
