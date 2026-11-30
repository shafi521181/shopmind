# PAY-0 — Payment Architecture & Gap Audit

**Date:** 2026-11-22  
**Mode:** READ-ONLY (no code, DB, `.env`, deploy, or commit changes)  
**Baseline:** COM-2B live payment gateway **NOT TESTED**; Checkpoint L1 adapters exist (2026-11-17); public launch **NOT READY**.

---

## 1. Existing capabilities

### Core stack (backend)

| Piece | Evidence | Class |
| --- | --- | --- |
| `PaymentProvider` contract (initiate / verify / parseWebhook / queryStatus / refund) | `Services/Payments/Contracts` | **IMPLEMENTED** |
| `PaymentProviderManager` (`sandbox` \| `sslcommerz` \| `bkash` + unavailable stub) | Manager + `UnavailableLivePaymentProvider` | **IMPLEMENTED** |
| `SandboxPaymentProvider` (labeled fictional; HMAC webhook tests) | Provider + `PaymentCodShippingReturnTest` | **IMPLEMENTED** |
| `SslCommerzPaymentProvider` + `SslCommerzClient` (EasyCheckout v4) | Providers under `Providers/SslCommerz` | **IMPLEMENTED** (code) |
| `BkashPaymentProvider` + `BkashClient` (Tokenized Checkout `0001`) | Providers under `Providers/Bkash` | **IMPLEMENTED** (code) |
| `PaymentService` (initiate, apply outcome, amount/currency guard, reconcile) | `PaymentService` | **IMPLEMENTED** |
| `PaymentWebhookService` (signature, idempotent events, apply) | `PaymentWebhookService` + `PaymentWebhookEvent` | **IMPLEMENTED** |
| Models: `PaymentAttempt`, `PaymentTransaction`, `PaymentWebhookEvent`, `Refund` | Eloquent models | **IMPLEMENTED** |
| Attempt statuses (`initiated` → `requires_action` → `succeeded`/`failed`/…) | `PaymentAttemptStatus` | **IMPLEMENTED** |
| Config + `.env.example` gates (`PAYMENT_PROVIDER`, SSLCZ/BKASH flags) | `config/shopmind.php` payments | **IMPLEMENTED** |
| Default `PAYMENT_PROVIDER=sandbox` | `.env.example` / config | **IMPLEMENTED** |

### APIs & callbacks

| Piece | Class |
| --- | --- |
| `POST /api/v1/orders/{orderNumber}/payments/initiate` | **IMPLEMENTED** |
| `POST /api/v1/webhooks/payments/{provider}` | **IMPLEMENTED** |
| Browser callbacks SSLCommerz success/fail/cancel + bKash (non-authoritative alone) | **IMPLEMENTED** |
| Staff reconcile attempt endpoint | **IMPLEMENTED** |
| SSLCommerz IPN: `verify_sign` + server `validationserverAPI` before capture | **IMPLEMENTED** |
| bKash: callback → execute/query; optional `X-Bkash-Signature` HMAC | **PARTIAL** (secret optional → weaker if unset) |
| Duplicate webhook / transaction idempotency | **IMPLEMENTED** (mocked tests) |
| Amount mismatch → no capture | **IMPLEMENTED** (mocked) |
| Payload sanitizer (no PAN/CVV persistence) | **IMPLEMENTED** |

### COD

| Piece | Class |
| --- | --- |
| Eligibility (enabled, max amount, divisions, blocked districts) | **IMPLEMENTED** |
| Collection independent of delivery; remittance ledger | **IMPLEMENTED** |
| Admin Order Detail COD collect / reverse | **IMPLEMENTED** |
| Checkout path hard-wired to COD in live storefront | **PARTIAL** (works; blocks online UX) |

### Refunds & finance

| Piece | Class |
| --- | --- |
| `RefundService` (idempotent; COD ledger vs provider refund) | **IMPLEMENTED** |
| Provider `refund()` on SSLCommerz / bKash / sandbox | **IMPLEMENTED** (code; mocked bKash refund in L1) |
| Finance refunds list / ops surfaces | **PARTIAL** (ledger UI exists; live gateway refund E2E unverified) |
| Settlement / bank reconciliation automation | **PARTIAL** / **UNVERIFIED** vs live merchant statements |

### Admin / storefront UI

| Piece | Class |
| --- | --- |
| Admin Order Detail payment status / attempts / COD | **IMPLEMENTED** |
| Finance “Payments” ledger navigation | **IMPLEMENTED** (renamed mapping) |
| Admin **Payment Settings** | **MISSING** (`system-payments` mapping missing; secrets stay in server env — correct for secrets) |
| Live storefront checkout payment method picker | **MISSING** — `LiveCheckoutView` forces `payment_method_code: "cod"` |
| Storefront initiate → redirect → confirmation for online | **MISSING** / **UNVERIFIED** as product UX |
| Design checkout payment radios | **PARTIAL** (design/demo; not live path) |

### Tests & prior docs

| Piece | Class |
| --- | --- |
| `SslCommerzBkashAdapterTest` (5 cases, mocked Http) | **IMPLEMENTED** |
| `PaymentCodShippingReturnTest` (sandbox webhook, COD, returns) | **IMPLEMENTED** |
| Checkpoint L1 docs under `docs/payments/` | **IMPLEMENTED** (architecture / states / webhooks / activation) |
| Real merchant sandbox browser E2E | **UNVERIFIED** / **BLOCKED** (no credentials) |
| Live production charges | **UNVERIFIED** / **BLOCKED** |

---

## 2. Missing / partial / unverified (gap summary)

| Capability | Class | Notes |
| --- | --- | --- |
| Live SSLCommerz merchant sandbox/production | **UNVERIFIED** | Adapters exist; credentials absent; COM-2B item 19 NOT TESTED |
| Live bKash sandbox/production | **UNVERIFIED** | Same |
| Storefront online checkout UX | **MISSING** | Must select method, call initiate, follow `redirect_url`, handle return |
| Guest online pay after place-order | **MISSING** / **PARTIAL** | Initiate API requires customer/staff auth today |
| Mandatory bKash webhook HMAC in production | **PARTIAL** | Works without secret via execute/query; risk if misconfigured |
| Admin payment ops settings (non-secret status: enabled/sandbox flags) | **MISSING** | Optional; secrets must stay server-side |
| Failure recovery runbooks exercised live | **UNVERIFIED** | `reconcileUnknown` exists; not live-certified |
| Multi-currency beyond BDT | **UNVERIFIED** | Stack is BDT-centric (correct for BD MVP) |
| Nagad / other BD wallets | **MISSING** | Out of current architecture; do not invent |
| Inventory: online unpaid order reservation TTL | **IMPLEMENTED** in commerce | Interaction OK in cart/checkout tests; live pay delay edge cases **UNVERIFIED** |

---

## 3. Security risks (current posture)

| Risk | Severity | Mitigation already / gap |
| --- | --- | --- |
| Browser redirect treated as paid | High if buggy | **Mitigated in code** — SSLCZ needs IPN+validate; bKash execute/query |
| Webhook replay / duplicates | Medium | **Mitigated** — event + txn idempotency keys |
| Amount tampering on IPN | High | **Mitigated** — mismatch fails capture |
| Card data storage | Critical | **Mitigated** — sanitizer + contract forbid PAN/CVV |
| Live mode with empty secrets | High | **Mitigated** — `UnavailableLivePaymentProvider` until enabled+creds |
| bKash without `BKASH_WEBHOOK_SECRET` | Medium | **Partial** — relies on server execute; enforce secret for live |
| Secrets in `NEXT_PUBLIC_*` / admin UI | High if added | **Do not** — keep env-only |
| Admin manual payment status override | Medium | Exists for staff ops — must not replace gateway verification for online |
| Default sandbox mislabeled as live | Medium | Sandbox mode_label + warnings on initiate |

---

## 4. Credentials & dependencies

From `.env.example` / config (examples only; `.env` not read/edited):

| Dependency | Role |
| --- | --- |
| `PAYMENT_PROVIDER` | Default driver (`sandbox`) |
| `SSLCOMMERZ_ENABLED` + `STORE_ID` + `STORE_PASSWORD` | SSLCommerz gate |
| `SSLCOMMERZ_SANDBOX` | Host selection |
| `BKASH_ENABLED` + app key/secret + username/password | bKash gate |
| `BKASH_SANDBOX` / `BKASH_BASE_URL` | Host |
| `*_WEBHOOK_SECRET` | Sandbox HMAC; SSLCZ uses store password verify_sign; bKash optional HMAC |
| `APP_URL` | Builds IPN + callback URLs |
| `FRONTEND_URL` | Post-pay return deep links |
| Merchant panel registration | SSLCZ IPN + success/fail/cancel; bKash callback URL |
| HTTPS public URL | Required for provider callbacks |

External docs: SSLCommerz EasyCheckout v4; bKash Tokenized Checkout. No live dependency while `PAYMENT_PROVIDER=sandbox` and providers disabled.

---

## 5. Amount / inventory integrity (observed)

| Check | Class |
| --- | --- |
| Attempt amount = order `total_amount_minor` at initiate | **IMPLEMENTED** |
| Capture rejects amount/currency mismatch | **IMPLEMENTED** |
| Checkout totals server-side (not client fees) | **IMPLEMENTED** (commerce) |
| COD max / eligibility before place | **IMPLEMENTED** |
| Inventory reservation on checkout; cancel releases | **IMPLEMENTED** (commerce tests) |
| Paid transition only after capture outcome | **IMPLEMENTED** |
| Live “customer abandons gateway” reservation expiry behavior | **UNVERIFIED** in payment-specific E2E |

---

## 6. Recommended minimal PAY-1 checkpoints

Reuse L1 adapters + `PaymentService` / webhooks — **do not rebuild gateways**.

1. **PAY-1A — Storefront online path (minimal)**  
   Add payment method selection (COD + SSLCommerz and/or bKash when enabled); after place-order, call initiate; redirect; confirmation shows sandbox/live labels. Keep COD working without online.

2. **PAY-1B — One provider sandbox acceptance (authorized creds only)**  
   Prefer **SSLCommerz sandbox** first (IPN+validate already strongest). Mocked regression stays; real sandbox E2E when credentials approved. No production `*_SANDBOX=false`.

3. **PAY-1C — Failure & recovery**  
   Fail/cancel callbacks, duplicate IPN, amount mismatch, staff reconcile; guest/auth initiate rules clarified.

4. **PAY-1D — Refunds + ops**  
   Mocked provider refunds already; sandbox refund E2E when creds exist; keep COD refund ledger separate.

5. **Defer**  
   Admin Payment Settings UI (except optional non-secret status); Nagad; multi-currency; production go-live (separate written approval per L1 activation doc).

**Out of PAY-1:** shipping rebuild, marketplace wallets, storing card data, inventing webhook schemes.

---

## 7. Public launch

**NOT READY** — live Bangladesh online payment not credentialed or storefront-wired; COM-2B item 19 still open. Sandbox + COD remain the safe defaults.

## STOP

PAY-0 complete. Single deliverable: this file. No implementation.
