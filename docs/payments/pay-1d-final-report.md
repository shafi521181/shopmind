# PAY-1D — Admin Payment Settings & Refund Operations

**Date:** 2026-11-22  
**Mode:** Admin settings + transaction visibility + refund ops (no new adapters; no real gateway calls; no `.env` / shared MySQL / deploy / commit)  
**Verdict:** **PASS WITH BLOCKERS** — Admin settings/RBAC/refund guards **PASS** (isolated); real merchant refund/settings E2E **BLOCKED**  
**Public launch:** **NOT READY**

---

## 1. Audit (avoid duplicates)

| Surface | Pre-PAY-1D | PAY-1D action |
| --- | --- | --- |
| Admin Payment Settings | **MISSING** (`system-payments`) | **Added** |
| Finance transactions list/detail | Present (`FinanceReportController`) | Enhanced provider/order fields; secret mask kept |
| Finance refunds list/detail | Present | Kept; added authorized initiate |
| Order Detail return refunds / COD | Present | Unchanged |
| Gateway credentials UI | Must not exist | **Confirmed** — env-only |

---

## 2. Implemented Admin features

1. **Payment Settings** (`GET/PUT /staff/payments/settings`, `settings.manage`)  
   - Toggle COD / SSLCommerz / bKash via `Setting` group `payments.method_enabled`  
   - Readiness: `credentials_ready`, `sandbox_mode`, blockers — **no secrets**  
   - Reject enable of SSLCommerz/bKash when credentials missing (`payment_credentials_missing`)  
   - Catalog `/payments/methods` + `PaymentProviderManager::isConfigured` + COD eligibility respect toggles  
2. **Transactions** — list/detail include order number, provider, amount, currency, status, timestamps; payload secrets stripped  
3. **Refunds** — `POST /staff/finance/orders/{orderNumber}/refunds` (`finance.manage`) reuses `RefundService` (idempotency, over-refund, captured attempt)  
4. **Admin UI** — `/admin/settings/payments`; Finance Refunds initiate form; nav `system-payments` functional  
5. **Sandbox default** labeled; Admin cannot mark orders paid from Payment Settings

---

## 3. Files changed

| Area | Files |
| --- | --- |
| Backend | `PaymentSettingsService.php`, `PaymentSettingsAdminController.php`, `PaymentProviderManager.php`, `PaymentController.php`, `CodService.php`, `FinanceOpsController.php`, `FinanceReportController.php`, `routes/api.php` |
| Admin | `payment-settings.ts`, `PaymentSettingsPage.tsx` (+test), `AdminSettingsLayout.tsx`, `routes/index.tsx`, `navigation.ts` (+test), `finance.ts`, `FinancePages.tsx` |
| Tests | `PaymentSettingsRefundAdminTest.php` |
| Docs | `docs/payments/pay-1d-final-report.md` |

---

## 4. Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `PaymentSettingsRefundAdminTest` | 5 passed (48 assertions) | **0** |
| `PaymentCodShippingReturnTest` + `StorefrontOnlinePaymentFlowTest` | 11 passed (107 assertions) | **0** |
| Admin `PaymentSettingsPage.test.tsx` + `navigation.test.ts` | passed (vitest) | **0** |

Coverage: settings RBAC; secret-free overview; enable without credentials blocked; COD disable + SSL enable with creds; transactions mask; refund 403/idempotent/over-refund.

---

## 5. RBAC / refund verification

| Action | Permission | Result |
| --- | --- | --- |
| Payment settings read/write | `settings.manage` | Support **403**; Admin **OK** |
| Transaction/refund ledger | `finance.view` | Unchanged |
| Initiate refund | `finance.manage` | Support **403**; Manager **OK** |
| Duplicate idempotency key | — | Returns same refund |
| Over-refund | — | `refund_exceeds_total` |
| Mark paid from settings | — | **Not offered** |

---

## 6. Remaining blockers

| Blocker | Class |
| --- | --- |
| Real SSLCommerz/bKash credentials + live refund E2E | **REAL SANDBOX/LIVE BLOCKED** |
| bKash create `mode` unverified | Unchanged |
| Admin order payment-status override still exists (ops risk; not removed this checkpoint) | Residual |
| Public launch | **NOT READY** |

---

## STOP

PAY-1D complete. No deploy/commit. Public launch: **NOT READY**.
