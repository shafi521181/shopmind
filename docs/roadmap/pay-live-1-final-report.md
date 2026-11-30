# PAY-LIVE-1 — Payment Provider Readiness & Sandbox Acceptance

**Date:** 2026-11-23  
**Mode:** Mocked HTTP contracts + readiness; **no** real initiate/capture/refund; no `.env` edits; no shared MySQL mutations; no deploy/commit  
**Baselines:** `docs/payments/pay-final-acceptance-report.md`, `cred-0-provider-readiness.md`, `roadmap-2-final-code-reconciliation.md`  
**Public launch:** **NOT READY**

---

## Verdict: **PASS** (mocked contracts) · Sandbox/live: **BLOCKED**

SSLCommerz and bKash adapters retain PAY-FINAL security guarantees. PAY-LIVE-1 adds readiness states (MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED), verifies signature **before** provider validate/execute, maps gateway timeouts, and documents merchant onboarding. **No authorized merchant sandbox E2E was run — do not claim sandbox or live acceptance.**

---

## Provider contract status

| Provider | Contract (mocked) | Readiness now | Sandbox E2E | Live |
| --- | --- | --- | --- | --- |
| COD | **PASS** (unchanged) | CONFIGURED | N/A | Offline |
| Sandbox | **PASS** | MOCKED | N/A | N/A |
| SSLCommerz EasyCheckout v4 | **PASS** (initiate, IPN+validate, cancel, amount mismatch, duplicate) | MOCKED→CONFIGURED when env set | **BLOCKED** | **BLOCKED** |
| bKash Tokenized Checkout | **PASS** (create/execute/refund mocked; failure callback) | MOCKED→CONFIGURED when env set | **BLOCKED** | **BLOCKED** |
| bKash create `mode` | Wired via `BKASH_CREATE_MODE` (default `0001`) | **UNVERIFIED** vs docs `0011` | Needs merchant confirmation | — |

Settlement currency remains **BDT**. Browser redirect alone never marks paid.

---

## Implemented / reused

**Reused:** `SslCommerzPaymentProvider` / `Client`, `BkashPaymentProvider` / `Client`, `PaymentService::applyProviderOutcome` (amount/currency + txn idempotency), COD path, PAY-FINAL admin mark-paid block, `PayloadSanitizer`.

**PAY-LIVE-1 changes:**
1. `PaymentProviderReadinessService` — MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED (`live_verified_claim` always false until human E2E evidence).
2. Staff `GET /staff/payments/readiness` + settings overview embeds readiness (no secrets).
3. `PaymentWebhookService` — **signature verify before** `parseWebhook` (prevents validate/execute on forged IPN).
4. SSLCommerz / bKash clients — `ConnectionException` → `*_timeout` DomainException (504).
5. Config: `live_calls_authorized` flags + `bkash.create_mode` (no `.env` file edits).
6. Focused `PayLive1ReadinessTest` (cancel, invalid sig no HTTP, duplicate capture, timeout, bKash failure, RBAC).

---

## Files

| Path | Role |
| --- | --- |
| `app/Services/Payments/PaymentProviderReadinessService.php` | Readiness + onboarding checklist |
| `app/Services/Payments/PaymentWebhookService.php` | Verify-before-parse |
| `app/Services/Payments/PaymentSettingsService.php` | Embed readiness |
| `app/Http/Controllers/.../PaymentSettingsAdminController.php` | `readiness` action |
| `Providers/SslCommerz/SslCommerzClient.php` | Timeout mapping |
| `Providers/Bkash/BkashClient.php` | Timeout mapping |
| `Providers/Bkash/BkashPaymentProvider.php` | Configurable create mode |
| `config/shopmind.php` | Auth flags + create_mode |
| `routes/api.php` | readiness route |
| `tests/.../PayLive1ReadinessTest.php` | Focused mocked tests |
| `docs/roadmap/pay-live-1-final-report.md` | This report |

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `PayLive1ReadinessTest` (7) | **passed** | **0** |
| `SslCommerzBkashAdapterTest` (5) | **passed** | **0** |
| `PaymentFinalSecurityAcceptanceTest` + `PaymentSettingsRefundAdminTest` | **passed** | **0** |

Combined adapter+PAY-LIVE-1 filter: **12 passed (86 assertions)**. No real merchant hosts contacted. Full regression / browser: **not run**.

---

## Mock vs sandbox / live

| Layer | Status |
| --- | --- |
| Mocked HTTP contracts | **PASS** |
| CONFIGURED (creds in env) | Possible; **not** tested with real secrets here |
| AUTHORIZED (`PAYMENT_*_LIVE_CALLS_AUTHORIZED`) | Default **false** |
| LIVE VERIFIED | **false** — requires authorized sandbox/live E2E evidence |
| Real sandbox initiate/IPN/refund | **BLOCKED** |
| Production (`*_SANDBOX=false`) | **BLOCKED** |

---

## Merchant onboarding (exact)

1. Obtain SSLCommerz / bKash **sandbox** merchant credentials from provider portals.  
2. Set **server** env only: `SSLCOMMERZ_*`, `BKASH_*` (never frontend public vars / Admin forms).  
3. Public **HTTPS** `APP_URL` required for IPN/callback.  
4. Register SSLCommerz:  
   - IPN `{APP_URL}/api/v1/webhooks/payments/sslcommerz`  
   - success/fail/cancel `{APP_URL}/api/v1/payments/callbacks/sslcommerz/{success|fail|cancel}`  
5. Register bKash callback: `{APP_URL}/api/v1/payments/callbacks/bkash`  
6. Keep `SSLCOMMERZ_SANDBOX=true` / `BKASH_SANDBOX=true`.  
7. Confirm bKash create `mode` (`0001` vs `0011`) in writing — currently **UNVERIFIED**.  
8. Set `PAYMENT_SSLCOMMERZ_LIVE_CALLS_AUTHORIZED` / `PAYMENT_BKASH_LIVE_CALLS_AUTHORIZED` only when ops authorizes outbound calls.  
9. Run authorized sandbox E2E (success, fail, cancel, refund, duplicate IPN) → then set LIVE VERIFIED in a future report.  
10. Do **not** flip production until REL-FINAL.

---

## Credential & HTTPS blockers

| Blocker | Class |
| --- | --- |
| Merchant sandbox store id/password / bKash app keys | **BLOCKED** |
| Public HTTPS APP_URL + panel URL registration | **BLOCKED** (ops) |
| Explicit live-call authorization flags | Default off |
| bKash mode confirmation | **UNVERIFIED** |
| Authorized sandbox E2E evidence | **BLOCKED** |
| Live production | **BLOCKED** |

---

## Acceptance checklist

- [x] Payment contracts pass mocked HTTP tests  
- [x] No double capture/settlement (idempotent webhook + txn key)  
- [x] Invalid callbacks cannot mark orders paid  
- [x] Secrets never in readiness/API payloads  
- [x] BDT checkout + COD unchanged  
- [x] Real provider acceptance **BLOCKED** until authorized  

**PAY-LIVE-1:** **PASS** (mocked) / **BLOCKED** (sandbox & live) · **Public launch: NOT READY**

## STOP

PAY-LIVE-1 complete.
