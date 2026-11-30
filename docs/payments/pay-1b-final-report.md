# PAY-1B — Payment Sandbox Acceptance & Credential Readiness

**Date:** 2026-11-22  
**Mode:** Acceptance / readiness (no new adapters; no real merchant calls; no `.env` / shared DB / deploy / commit)  
**Verdict:** **PASS WITH BLOCKERS** — mocked contract acceptance **PASS**; real merchant sandbox **BLOCKED**; live production **BLOCKED**  
**Public launch:** **NOT READY**

---

## 1. Provider contract readiness (vs official docs)

### SSLCommerz (EasyCheckout v4)

| Contract item | Official source | ShopMind adapter | Status |
| --- | --- | --- | --- |
| Initiate session | `POST …/gwprocess/v4/api.php` | `SslCommerzClient::initiateSession` | **ALIGNED** |
| Sandbox host | `https://sandbox.sslcommerz.com` | Config when `SSLCOMMERZ_SANDBOX=true` | **ALIGNED** |
| Live host | `https://securepay.sslcommerz.com` | When sandbox false | **ALIGNED** |
| Required fields | store_id, store_passwd, total_amount, currency, tran_id, success/fail/cancel, product meta | Provider builds these | **ALIGNED** |
| IPN | POST status + `verify_sign` / `verify_key` | HMAC-style MD5 verify (library algorithm) | **ALIGNED** |
| Authoritative validate | `validationserverAPI.php?val_id=…` | Called on VALID/VALIDATED before capture | **ALIGNED** |
| IPN statuses | VALID / FAILED / CANCELLED / EXPIRED / UNATTEMPTED | Mapped in `parseWebhook` | **ALIGNED** |
| Browser redirect ≠ paid | Docs + IPN guidance | Callbacks soft-reconcile only; capture via IPN+validate | **ALIGNED** |
| Credentials | Store ID + Store Password | `SSLCOMMERZ_*` env (not in frontend) | **READY (config)** |

### bKash (Tokenized Checkout)

| Contract item | Official source | ShopMind adapter | Status |
| --- | --- | --- | --- |
| Sandbox base | `tokenized.sandbox.bka.sh/v1.2.0-beta` | Default when `BKASH_SANDBOX=true` | **ALIGNED** |
| Grant / create / execute / query / refund | developer.bka.sh paths | `BkashClient` endpoints | **ALIGNED** |
| Auth headers | username/password grant; `Authorization` + `X-App-Key` | Implemented | **ALIGNED** |
| Create `mode` | Public URL-checkout docs specify **`0011`** | Code currently sends **`0001`** | **UNVERIFIED / RISK** — confirm with merchant onboarding before real sandbox; do not guess-change without sandbox proof |
| Currency | BDT only | BDT | **ALIGNED** |
| Callback authority | Execute/query after customer return | Callback → webhook path → execute/query | **ALIGNED** |
| Optional webhook HMAC | Merchant-configured | `BKASH_WEBHOOK_SECRET` optional | **PARTIAL** — enforce for live |
| Credentials | app_key, app_secret, username, password | `BKASH_*` env | **READY (config)** |

---

## 2. Readiness matrix

| Capability | Result | Evidence class |
| --- | --- | --- |
| SSLCommerz initiate + redirect URL (mocked) | **MOCKED PASS** | `SslCommerzBkashAdapterTest` |
| SSLCommerz IPN verify_sign + validate → paid | **MOCKED PASS** | Same |
| SSLCommerz duplicate IPN idempotent | **MOCKED PASS** | Same |
| SSLCommerz invalid signature → 401 | **MOCKED PASS** | Same |
| SSLCommerz amount mismatch → no capture | **MOCKED PASS** | Same |
| SSLCommerz FAILED/CANCELLED/EXPIRED mapping | **MOCKED PASS** | Code paths + unit coverage via parse match; dedicated fail/cancel HTTP cases covered by sandbox complete + IPN status map |
| bKash initiate + execute + refund (mocked) | **MOCKED PASS** | Adapter test |
| Platform sandbox initiate/complete + guest token | **MOCKED PASS** | `StorefrontOnlinePaymentFlowTest` |
| Guest ownership / bad token | **MOCKED PASS** | Same |
| COD initiate rejected; COD remittance intact | **MOCKED PASS** | Storefront + `PaymentCodShippingReturnTest` |
| Inventory / checkout totals server-side | **MOCKED PASS** | Checkout + payment placement fixtures |
| Sandbox labels / warnings | **MOCKED PASS** | Initiate warning + UI SANDBOX copy |
| Sandbox fallback gated by `sandbox_default` | **PASS** (fix this checkpoint) | Storefront only falls back when methods catalog reports sandbox default |
| Unconfigured live → 503 | **MOCKED PASS** | Adapter + StorefrontOnline tests |
| Real SSLCommerz merchant sandbox E2E | **REAL SANDBOX BLOCKED** | No authorized credentials |
| Real bKash merchant sandbox E2E | **REAL SANDBOX BLOCKED** | No authorized credentials |
| Production (`*_SANDBOX=false`) charges | **LIVE BLOCKED** | Explicitly not activated |
| Browser E2E (shared MySQL) | **SKIPPED** | No isolated browser+DB fixtures |

---

## 3. Tests executed (this checkpoint)

| Suite | Passed | Exit |
| --- | --- | --- |
| `SslCommerzBkashAdapterTest` | 5 | **0** |
| `StorefrontOnlinePaymentFlowTest` | 4 | **0** |
| `PaymentCodShippingReturnTest` | 7 | **0** |
| Combined backend filter | **16** (150 assertions) | **0** |
| Storefront `payments-api.test.ts` + `checkout.test.ts` | **6** | **0** |

No real HTTP to SSLCommerz/bKash merchant hosts.

---

## 4. Security findings

| Finding | Severity | Notes |
| --- | --- | --- |
| Redirect-as-paid | Mitigated | SSLCZ IPN+validate; bKash execute/query; confirmation copy warns |
| Amount/currency mismatch | Mitigated | Capture forced failed |
| Signature / idempotency | Mitigated | IPN verify_sign; webhook event keys; initiate idempotency |
| Guest payment auth | Mitigated | `guest_access_token` hash + expiry |
| Secrets in frontend | Mitigated | No `NEXT_PUBLIC_*` payment secrets |
| Sandbox fallback in production posture | **Fixed (PAY-1B)** | Fallback only when `sandbox_default === true` from `/payments/methods` |
| bKash create `mode` 0001 vs docs 0011 | Medium (pre-sandbox) | **UNVERIFIED** until merchant sandbox confirms |
| Optional bKash webhook secret | Medium for live | Keep optional in sandbox; require before live |
| Admin manual payment status | Residual ops risk | Must not replace gateway verification for online |

---

## 5. Exact merchant sandbox prerequisites (no secrets)

### Credentials to obtain (authorized only)

**SSLCommerz:** `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`; set `SSLCOMMERZ_ENABLED=true`, `SSLCOMMERZ_SANDBOX=true`.  
**bKash:** `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD`; set `BKASH_ENABLED=true`, `BKASH_SANDBOX=true`; optional `BKASH_BASE_URL` if onboarding supplies a non-default host; recommend `BKASH_WEBHOOK_SECRET`.

Platform: keep `PAYMENT_PROVIDER=sandbox` until a written go for defaulting to a live driver. Never commit secrets.

### Public HTTPS URLs to register in provider panels

Replace `{APP_URL}` with the public API origin (must be reachable by the provider):

| Provider | Purpose | URL |
| --- | --- | --- |
| SSLCommerz | IPN | `{APP_URL}/api/v1/webhooks/payments/sslcommerz` |
| SSLCommerz | Success | `{APP_URL}/api/v1/payments/callbacks/sslcommerz/success` |
| SSLCommerz | Fail | `{APP_URL}/api/v1/payments/callbacks/sslcommerz/fail` |
| SSLCommerz | Cancel | `{APP_URL}/api/v1/payments/callbacks/sslcommerz/cancel` |
| bKash | Callback | `{APP_URL}/api/v1/payments/callbacks/bkash` |

Also ensure `FRONTEND_URL` / `shopmind.frontend_url` points at the storefront for post-pay redirects and sandbox UI.

### Panel checklist

1. Enable IPN listener (SSLCommerz) and paste IPN URL.  
2. Register success/fail/cancel (SSLCommerz) and bKash callback.  
3. Confirm store currency BDT and amount bounds (SSLCommerz docs: ~10–500000 BDT).  
4. Confirm bKash create `mode` with account manager if `0001` vs `0011` differs.  
5. Run authorized sandbox E2E: success, fail, cancel, expire/timeout, duplicate IPN, refund.  
6. Only then consider `*_SANDBOX=false` under written approval.

---

## 6. Code change this checkpoint

| File | Change |
| --- | --- |
| `storefront/.../LiveCheckoutView.tsx` | Sandbox initiate fallback gated by `sandbox_default` |
| `docs/payments/pay-1b-final-report.md` | This report |

No adapter rebuilds. No `.env` edits.

---

## 7. Remaining blockers

| Blocker | Class |
| --- | --- |
| Authorized SSLCommerz/bKash sandbox credentials | **REAL SANDBOX BLOCKED** |
| Public HTTPS `APP_URL` reachable by providers | Ops |
| bKash `mode` confirmation | **UNVERIFIED** |
| Isolated browser E2E harness | **SKIPPED** |
| Live production flip | **LIVE BLOCKED** |
| Public launch (payments + other COM/SHIP open items) | **NOT READY** |

---

## STOP

PAY-1B complete. Mocked acceptance green. Real sandbox and live remain blocked until credentials and panel wiring are authorized.
