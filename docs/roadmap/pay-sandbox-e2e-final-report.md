# PAY-SANDBOX-E2E — Payment Sandbox Acceptance & Evidence

**Date:** 2026-11-24  
**Mode:** Prerequisite audit + focused mocked PHPUnit only; **no** `.env` edits; **no** shared MySQL mutations; **no** unauthorized/real provider calls; **no** deploy/commit  
**Baselines:** `roadmap-3-final-reconciliation.md`, `pay-live-1-final-report.md`, `docs/payments/pay-final-acceptance-report.md`, `cred-0-provider-readiness.md`  
**Public launch:** **NOT READY**

---

## Verdict: **BLOCKED** (real sandbox) · Mocked contracts: **PASS**

Real merchant sandbox E2E was **not attempted**. Prerequisites for authorized SSLCommerz/bKash sandbox calls are missing (credentials, authorize flags, public HTTPS callbacks, isolated disposable order environment). Mocked HTTP integrity suites were re-run and **PASS**. **SANDBOX_VERIFIED is not claimed** for either provider.

---

## 1. Prerequisite audit (no secret values)

| Check | Observed (local) | Gate |
| --- | --- | --- |
| `APP_URL` | `http://127.0.0.1:8000` | **FAIL** — not HTTPS |
| Default provider | `sandbox` | OK for local |
| `PAYMENT_LIVE_CALLS_AUTHORIZED` | `false` | Blocks outbound |
| SSLCommerz enabled | `false` | — |
| `SSLCOMMERZ_STORE_ID` / password present | **false** / **false** | **credentials_missing** |
| `PAYMENT_SSLCOMMERZ_LIVE_CALLS_AUTHORIZED` | `false` | Not authorized |
| `SSLCOMMERZ_SANDBOX` | `true` (default) | Sandbox host intended |
| bKash enabled | `false` | — |
| bKash app key/secret/user/pass present | **all false** | **credentials_missing** |
| `PAYMENT_BKASH_LIVE_CALLS_AUTHORIZED` | `false` | Not authorized |
| `BKASH_CREATE_MODE` | `0001` (config default) | **UNVERIFIED** vs merchant docs `0011` — not assumed |
| Isolated disposable merchant sandbox DB / orders | PHPUnit `sqlite :memory:` only for mocks; **no** dedicated sandbox commerce DB for real gateway | **FAIL** for real E2E |
| Shared MySQL mutation allowed | **No** (constraint) | Real initiate against shared catalog/orders **forbidden** |

**Decision:** Do **not** execute real provider sandbox payments. Do **not** flip authorize flags or write credentials.

---

## 2. Provider classification

| Provider | Classification | Notes |
| --- | --- | --- |
| ShopMind internal `sandbox` | **MOCKED_VERIFIED** | Default offline path; not a merchant gateway |
| COD | N/A (offline) | Unchanged; collection-gated |
| **SSLCommerz** | **MOCKED_VERIFIED** + **BLOCKED** (sandbox E2E) | Not SANDBOX_CONFIGURED (no creds); not SANDBOX_AUTHORIZED; **not SANDBOX_VERIFIED** |
| **bKash** | **MOCKED_VERIFIED** + **BLOCKED** (sandbox E2E) | Same; create `mode` remains **UNVERIFIED** |

Ladder (checkpoint taxonomy):

| State | SSLCommerz | bKash |
| --- | --- | --- |
| MOCKED_VERIFIED | **Yes** (PHPUnit) | **Yes** |
| SANDBOX_CONFIGURED | **No** | **No** |
| SANDBOX_AUTHORIZED | **No** | **No** |
| SANDBOX_VERIFIED | **No** | **No** |
| BLOCKED (real sandbox) | **Yes** | **Yes** |

Mocked HTTP ≠ SANDBOX_VERIFIED.

---

## 3. Contract surface (code — not live evidence)

| Area | SSLCommerz | bKash |
| --- | --- | --- |
| Hosts | `sandbox.sslcommerz.com` / `securepay.sslcommerz.com` | `tokenized.sandbox.bka.sh` / `tokenized.pay.bka.sh` |
| Callbacks | success / fail / cancel + IPN webhook | single callback |
| Capture rule | Provider validate **before** paid; browser redirect alone ≠ paid | execute/query before capture |
| Currency | **BDT** settlement | **BDT** |
| Integrity | Amount/currency match; txn idempotency; order ownership | Same |
| Duplicate / replay | Idempotent capture; invalid signature → no validate HTTP | Rejection callback ≠ capture |
| Timeout | Mapped domain `*_timeout` | Same |
| Reconcile | `payments:reconcile-pending` + provider query (mocked) | Same |
| Logs | `PayloadSanitizer` on provider payloads | Same |
| Admin override | Online mark-paid blocked (PAY-FINAL) | Same |

Registered path templates (require public HTTPS `APP_URL`):

- `{APP_URL}/api/v1/webhooks/payments/sslcommerz`
- `{APP_URL}/api/v1/payments/callbacks/sslcommerz/{success|fail|cancel}`
- `{APP_URL}/api/v1/payments/callbacks/bkash`

---

## 4. Mocked vs real sandbox evidence

| Evidence type | Result |
| --- | --- |
| Focused mocked PHPUnit (`Http::fake` / isolated sqlite) | **PASS** — 25 tests, 213 assertions, exit **0** |
| Real SSLCommerz sandbox initiate/IPN/refund | **NOT RUN** / **BLOCKED** |
| Real bKash sandbox create/execute/refund | **NOT RUN** / **BLOCKED** |
| Witnessed transaction IDs / sanitized provider bodies | **None** (no real calls) |
| SANDBOX_VERIFIED claim | **false** |

### Tests executed

```text
php artisan test --filter="PayLive1ReadinessTest|SslCommerzBkashAdapterTest|PaymentFinalSecurityAcceptanceTest|PaymentFailureRecoveryReconciliationTest|PaymentSettingsRefundAdminTest"
```

| Suite | Result | Exit |
| --- | --- | --- |
| `PayLive1ReadinessTest` (7) | passed | 0 |
| `SslCommerzBkashAdapterTest` (5) | passed | 0 |
| `PaymentFinalSecurityAcceptanceTest` (3) | passed | 0 |
| `PaymentFailureRecoveryReconciliationTest` (5) | passed | 0 |
| `PaymentSettingsRefundAdminTest` (5) | passed | 0 |
| **Total** | **25 passed (213 assertions)** | **0** |

Coverage re-confirmed: readiness never LIVE_VERIFIED / no secrets; cancel & invalid signature cannot mark paid; duplicate capture idempotent; amount mismatch reject; timeout mapping; bKash rejection; retry without new order; stock held on expire; admin cannot mark online paid; enable without credentials blocked; refund RBAC/idempotency.

---

## 5. Payment integrity findings (mocked)

| Control | Status |
| --- | --- |
| Provider-side validation before paid | **PASS** (mocked) |
| Amount + **BDT** currency match | **PASS** (mocked) |
| Order ownership / guest guards | **PASS** (mocked) |
| Duplicate IPN / concurrent capture | **PASS** (idempotent) |
| Fail / cancel / expire paths | **PASS** (mocked) |
| No double settle / refund over-capture | **PASS** (mocked) |
| Inventory: held while uncertain; not released incorrectly on expire case | **PASS** (mocked suite) |
| Credential / PII redaction in payloads | **PASS** (sanitizer + readiness tests) |
| Real sandbox integrity | **BLOCKED** — not witnessed |

---

## 6. Credentials / HTTPS / data blockers

| Blocker | Exact ops step |
| --- | --- |
| Merchant sandbox store id/password (SSL) | Obtain from SSLCommerz portal; set **server** env only |
| Merchant bKash app key/secret/user/pass | Obtain from bKash portal; server env only |
| bKash create `mode` confirmation | Get **written** merchant confirmation (`0001` vs `0011`); set `BKASH_CREATE_MODE` accordingly — do not assume |
| Public HTTPS `APP_URL` | Terminate TLS; register IPN/callbacks in provider panels |
| Authorize flags | Ops sets `PAYMENT_SSLCOMMERZ_LIVE_CALLS_AUTHORIZED` / `PAYMENT_BKASH_LIVE_CALLS_AUTHORIZED` (or global) **only** for witnessed drill — agent must not flip |
| Isolated disposable orders | Provision sandbox/staging DB or disposable fixtures; **never** shared production MySQL |
| Provider panel registration | Wire HTTPS callback URLs listed in §3 |
| Enable flags | `SSLCOMMERZ_ENABLED` / `BKASH_ENABLED` after creds + HTTPS |
| Evidence pack | Capture txn IDs, sanitized responses, IPN/execute outcomes → then human marks SANDBOX_VERIFIED / LIVE_VERIFIED |

---

## 7. Acceptance checklist

- [x] Audit SSLCommerz / bKash readiness without exposing secrets  
- [x] Re-verify mocked contracts, transitions, integrity, redaction  
- [x] Confirm bKash mode **UNVERIFIED** (default `0001` not assumed correct)  
- [x] Classify providers; never mark SANDBOX_VERIFIED from mocks  
- [x] Skip real sandbox when prerequisites missing  
- [ ] Witnessed SSLCommerz sandbox E2E  
- [ ] Witnessed bKash sandbox E2E  
- [ ] Public launch  

**PAY-SANDBOX-E2E:** **BLOCKED** (real sandbox) · mocked **PASS** · **Public launch: NOT READY**

---

## STOP

PAY-SANDBOX-E2E complete. Do not start the next checkpoint unless requested.
