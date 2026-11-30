# PAY-1A — Storefront Online Payment Integration

**Date:** 2026-11-22  
**Verdict:** **PASS** (storefront COD + online initiate/redirect/return states on isolated fixtures). Live merchant charges **BLOCKED**.  
**Public launch:** **NOT READY**

---

## Checkout implementation

| Step | Behavior |
| --- | --- |
| Method selection | COD (default), SSLCommerz, bKash via `GET /api/v1/payments/methods` |
| COD | Unchanged place-order → confirmation; unpaid until collection; online initiate rejected (`cod_not_online`) |
| Online | Place order (server totals/shipping/inventory) → `POST …/payments/initiate` with `guest_access_token` → validate redirect → navigate |
| Live unavailable | Explicit `503 payment_provider_unavailable`; storefront falls back to **labeled sandbox** initiate (separate idempotency key) |
| Redirect allowlist | SSLCommerz/bKash hosts + same-origin `/checkout/sandbox-pay` only |
| Sandbox UI | `/checkout/sandbox-pay` → `POST /payments/sandbox/{attempt}/complete` (server apply; not browser-paid for live) |
| Return states | Confirmation reads `?payment=` → pending / success / failed / cancelled copy; **never** treats redirect as authoritative capture |
| Duplicate guard | Checkout `busy` + ref; payment `idempotency_key` reuse returns same attempt |

Adapters/webhooks/signatures unchanged. Default remains sandbox. No credentials in frontend.

---

## Files changed

| Path | Change |
| --- | --- |
| `backend/app/Services/Payments/PaymentProviderManager.php` | `isConfigured()` |
| `backend/app/Services/Payments/PaymentService.php` | Idempotent initiate; sandbox complete helper |
| `backend/app/Http/Controllers/Api/V1/Payments/PaymentController.php` | Methods catalog; guest-token auth; sandbox complete |
| `backend/routes/api.php` | Public methods/initiate/sandbox-complete (throttled) |
| `backend/tests/Feature/Api/V1/Payments/StorefrontOnlinePaymentFlowTest.php` | **New** |
| `storefront/src/services/live/payments-api.ts` (+ test) | Initiate/methods/safe redirect/return map |
| `storefront/src/features/checkout/components/LiveCheckoutView.tsx` | Payment radios + online flow |
| `storefront/src/features/checkout/components/LiveOrderConfirmation.tsx` | Return-state messaging |
| `storefront/src/features/checkout/components/SandboxPayView.tsx` | Sandbox simulator |
| `storefront/src/app/(checkout-shell)/checkout/sandbox-pay/page.tsx` | Route |
| `storefront/src/app/(storefront)/orders/confirmation/page.tsx` | Suspense for search params |
| `docs/payments/pay-1a-final-report.md` | This report |

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `StorefrontOnlinePaymentFlowTest` | **4 passed** | **0** |
| `PaymentCodShippingReturnTest` | **7 passed** | **0** |
| `SslCommerzBkashAdapterTest` | **5 passed** | **0** |
| Combined backend filter | **16 passed** (150 assertions) | **0** |
| Storefront `payments-api.test.ts` + `checkout.test.ts` | **6 passed** | **0** |

---

## Verification summary

| Check | Result |
| --- | --- |
| COD regression | **PASS** |
| Guest online initiate + idempotency + sandbox complete → paid | **PASS** (sqlite) |
| Bad guest token | **PASS** (401) |
| Cancel does not pay | **PASS** |
| Unconfigured SSLCommerz → 503 | **PASS** |
| Browser E2E against shared MySQL | **SKIPPED** |
| Real SSLCommerz/bKash charges | **BLOCKED** |

---

## Remaining blockers

- Authorized merchant sandbox credentials + real gateway E2E (PAY-1B)
- Shared MySQL / live env activation
- Admin Payment Settings (deferred)
- Live payments still block public launch

---

## STOP

PAY-1A complete. No deploy. No commit. No `backend/.env` edits. No real payment transactions.
