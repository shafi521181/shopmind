# PAY-FINAL — Payment Security & Acceptance

**Date:** 2026-11-22  
**Mode:** Acceptance + confirmed defect fix only (no new adapters; no real gateway calls; no `.env` / shared MySQL / deploy / commit)  
**Payment acceptance verdict:** **PASS WITH BLOCKERS** (mocked/isolated **PASS**; real merchant sandbox/live **BLOCKED**)  
**Public launch:** **NOT READY**

---

## 1. Admin payment-status override — findings & fix

### Paths audited

| Path | Role |
| --- | --- |
| `POST /staff/orders/{orderNumber}/payment-status` → `AdminOrderController::updatePaymentStatus` → `OrderService::markPaymentStatus` | Manual override (requires `finance.manage`) |
| COD collect/reverse via `CodService` | Legitimate COD accounting |
| `PaymentService::applyProviderOutcome` / reconcile / sandbox complete | Provider-verified capture |
| Finance `POST …/orders/{order}/refunds` → `RefundService` | Authorized refunds |
| Admin Payment Settings toggles | Enable/disable only — never marks paid |

### Confirmed defect (closed)

**Before:** Staff with `finance.manage` could mark **online** orders (`sslcommerz` / `bkash` / `sandbox`) **paid** via Admin UI/API without IPN/execute/query/reconcile.  
**After (PAY-FINAL):**

- Online → `paid` / `authorized` → **422** `online_provider_confirmation_required`
- Manual `refunded` / `partially_refunded` → **422** `refund_service_required`
- Online ops may only set `pending` / `failed` (with note); duplicate same-status is idempotent
- COD → `paid` still **422** `cod_collection_required` (collection path unchanged)
- Admin Order Detail UI: paid/authorized/refund options removed for online; copy states provider confirmation required

### Files changed

- `backend/app/Services/Commerce/OrderService.php`
- `admin/src/features/orders/OrderDetailPage.tsx`
- `backend/tests/Feature/Api/V1/Commerce/CartCheckoutOrderTest.php` (expectation aligned)
- `backend/tests/Feature/Api/V1/Payments/PaymentFinalSecurityAcceptanceTest.php` (**new**)
- `docs/payments/pay-final-acceptance-report.md`

---

## 2. Acceptance matrix (evidence-based)

| Capability | Result | Evidence |
| --- | --- | --- |
| COD selection + unpaid until collection | **PASS** | `PaymentCodShippingReturnTest`, `Com1…cod_collection…`, Final COD override test |
| SSLCommerz initiate + IPN+validate → paid (mocked) | **PASS** | `SslCommerzBkashAdapterTest` |
| SSLCommerz invalid sign / amount mismatch | **PASS** | Same |
| bKash initiate/execute/refund contract (mocked) | **PASS** | Same |
| Sandbox default + labeled sandbox complete | **PASS** | `StorefrontOnlinePaymentFlowTest`, config default |
| Admin Payment Settings toggles / no secrets | **PASS** | `PaymentSettingsRefundAdminTest`, Admin UI test |
| Enable live provider without credentials | **PASS** (blocked) | `payment_credentials_missing` |
| Checkout initiate + guest token + idempotency | **PASS** | Storefront online flow tests |
| Safe redirects / browser ≠ paid | **PASS** | PAY-1A/1C + callback soft reconcile |
| IPN/webhook auth + duplicate idempotency | **PASS** | Adapter + recovery tests |
| Amount/currency integrity on capture | **PASS** | Adapter mismatch + PaymentService guards |
| Retry / open-attempt reuse / no new order | **PASS** | `PaymentFailureRecoveryReconciliationTest` |
| Uncertain payments + scheduled reconcile | **PASS** (mocked) | Same + `payments:reconcile-pending` |
| Inventory held while uncertain / on fail | **PASS** | Recovery EXPIRED/fail cases |
| Refund RBAC / idempotency / over-refund | **PASS** | `PaymentSettingsRefundAdminTest` |
| Finance txn visibility (masked secrets) | **PASS** | Same |
| Admin cannot mark online paid | **PASS** | `PaymentFinalSecurityAcceptanceTest` + CartCheckout |
| Real SSLCommerz/bKash sandbox E2E | **BLOCKED** | No authorized credentials |
| Live production (`*_SANDBOX=false`) | **BLOCKED** | Explicitly not activated |
| bKash create `mode` 0001 vs docs 0011 | **UNVERIFIED** | No merchant evidence; unchanged |
| Isolated browser E2E | **SKIPPED** | No isolated browser+DB fixtures |

---

## 3. Tests executed

| Suite | Result | Exit |
| --- | --- | --- |
| Backend filter: Final + PAY-1A/1B/1C/1D payment suites + CartCheckout override + COD collection | **31 passed** (307 assertions) | **0** |
| Storefront `payments-api.test.ts` + `checkout.test.ts` | **6 passed** | **0** |
| Admin `PaymentSettingsPage.test.tsx` | **1 passed** | **0** |

No real HTTP to merchant hosts. No shared MySQL mutations outside RefreshDatabase.

---

## 4. Browser E2E

**SKIPPED** — no isolated browser harness / fixtures safe against shared MySQL. Prior PAY reports same.

---

## 5. Remaining blockers

| Blocker | Class |
| --- | --- |
| Authorized merchant sandbox credentials + panel IPN/callback wiring | **REAL SANDBOX BLOCKED** |
| bKash `mode` confirmation | **UNVERIFIED** |
| Live production flip | **LIVE BLOCKED** |
| Isolated browser E2E harness | **SKIPPED** |
| Public launch (payments + other open COM items) | **NOT READY** |

---

## STOP

PAY-FINAL complete. Mocked payment security acceptance **PASS WITH BLOCKERS**. Public launch: **NOT READY**.
