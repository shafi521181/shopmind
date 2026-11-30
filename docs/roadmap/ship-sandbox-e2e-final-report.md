# SHIP-SANDBOX-E2E — Pathao & Steadfast Sandbox Acceptance

**Date:** 2026-11-24  
**Mode:** Prerequisite audit + focused mocked PHPUnit only; **no** `.env` edits; **no** shared MySQL mutations; **no** unauthorized/real courier calls; **no** deploy/commit  
**Baselines:** `roadmap-3-final-reconciliation.md`, `ship-live-1-final-report.md`, `docs/shipping/ship-final-acceptance-report.md`, `cred-0-provider-readiness.md`  
**Isolated DB (mocks):** PHPUnit `sqlite` `:memory:`  
**Default provider:** **sandbox**  
**Public launch:** **NOT READY**

---

## Verdict: **BLOCKED** (real sandbox) · Mocked contracts: **PASS**

Real Pathao/Steadfast sandbox shipment E2E was **not attempted**. Credentials, authorize flags, public HTTPS webhooks, and disposable isolated orders are missing. Focused mocked lifecycle suites **PASS**. **SANDBOX_VERIFIED is not claimed** for either courier.

---

## 1. Prerequisite audit (no secret values)

| Check | Observed (local) | Gate |
| --- | --- | --- |
| `APP_URL` | `http://127.0.0.1:8000` | **FAIL** — not HTTPS |
| Default shipping provider | `sandbox` | OK for local |
| `SHIPPING_LIVE_CALLS_AUTHORIZED` | `false` | Blocks outbound |
| Pathao enabled | `false` | — |
| Pathao client_id / secret / username / password present | **all false** | **credentials_missing** |
| Pathao store_id / webhook_secret present | **false** | Pickup + webhook incomplete |
| `PATHAO_LIVE_CALLS_AUTHORIZED` | `false` | Not authorized |
| `PATHAO_SANDBOX` | `true` | Intended sandbox host |
| Pathao sandbox host | `courier-api-sandbox.pathao.com` | **Documented sandbox API** |
| Steadfast enabled | `false` | — |
| Steadfast api_key / secret_key / webhook_token present | **all false** | **credentials_missing** |
| `STEADFAST_LIVE_CALLS_AUTHORIZED` | `false` | Not authorized |
| `STEADFAST_SANDBOX` flag | `true` | Soft flag only |
| Steadfast base host | `portal.packzy.com` | **No separate public sandbox host documented** |
| Isolated disposable shipment orders | PHPUnit `:memory:` only; shared MySQL mutations forbidden | **FAIL** for real E2E |

**Decision:** Do **not** execute real courier HTTP. Do **not** flip authorize flags or write credentials.

---

## 2. Provider classification

| Provider | Sandbox environment | Classification | Notes |
| --- | --- | --- | --- |
| Internal `sandbox` courier | Fictional local | **MOCKED_VERIFIED** | Default; tracking explicitly fictional |
| **Pathao** | Official Aladdin sandbox API (`courier-api-sandbox.pathao.com`) | **MOCKED_VERIFIED** + **BLOCKED** (sandbox E2E) | Not SANDBOX_CONFIGURED / AUTHORIZED / VERIFIED |
| **Steadfast / Packzy** | **No separate public sandbox host documented** — merchant portal `portal.packzy.com` only | **MOCKED_VERIFIED** + **BLOCKED** | Record as **sandbox environment ambiguous / merchant-panel dependent**; still not SANDBOX_VERIFIED |

| Ladder state | Pathao | Steadfast |
| --- | --- | --- |
| MOCKED_VERIFIED | **Yes** | **Yes** |
| SANDBOX_CONFIGURED | **No** | **No** |
| SANDBOX_AUTHORIZED | **No** | **No** |
| SANDBOX_VERIFIED | **No** | **No** |
| BLOCKED (real sandbox) | **Yes** | **Yes** |
| Separate sandbox host | **Yes** (documented) | **No** (flag only; portal host) |

Mocked HTTP ≠ SANDBOX_VERIFIED.

---

## 3. Contract surface (code — not live evidence)

| Area | Pathao | Steadfast |
| --- | --- | --- |
| Create / track / cancel+sync | Adapter + mocked tests | Same |
| Merchant order reference | Mapped in create payload | Invoice / merchant ref |
| Recipient + COD + currency | COD amount mapped; settlement **BDT** | Same intent |
| Status mapping | Provider status → internal tracking | Same |
| Webhook auth | `X-PATHAO-Signature` + secret | Bearer token; optional `X-Signature` HMAC |
| Replay | Idempotency-Key / event fingerprint (24h) | Idempotency-Key + status dedupe |
| Timeout / retry / backoff | `timeout_seconds`, `max_attempts`, retry ms | Same |
| Scheduled reconcile | `shipping:sync-tracking` | Same |
| Zones / rates | Config + zone tables; checkout fee server-side | Independent of courier HTTP |
| Order / inventory on fail | Register/sync must not corrupt stock/totals | Asserted in mocked suites |
| Log redaction | Tokens/phones redacted in client errors | Same |
| HTTPS callbacks | `{APP_URL}/api/v1/webhooks/shipping/pathao` | `{APP_URL}/api/v1/webhooks/shipping/steadfast` |
| HTTP gate | Unauthorized → `shipping_live_calls_not_authorized` (no socket) | Same |

Checkout shipping **zones/rates** remain config-driven; courier booking is fulfillment-side only.

---

## 4. Mocked vs real sandbox evidence

| Evidence type | Result |
| --- | --- |
| Focused mocked PHPUnit (`Http::fake` / sqlite memory) | **PASS** — **37 tests**, **172 assertions**, exit **0** |
| Real Pathao sandbox create/track/cancel | **NOT RUN** / **BLOCKED** |
| Real Steadfast portal create/track | **NOT RUN** / **BLOCKED** |
| Witnessed consignment IDs / webhook bodies | **None** |
| SANDBOX_VERIFIED claim | **false** |

### Tests executed

```text
php artisan test --filter="ShipLive1CourierContractTest|PathaoShippingProviderTest|SteadfastShippingProviderTest|MultiCourierIntegrationAcceptanceTest|CourierStatusSyncRecoveryTest|ShippingZonesRatesSettingsTest"
```

| Suite | Result | Exit |
| --- | --- | --- |
| `PathaoShippingProviderTest` (7) | passed | 0 |
| `SteadfastShippingProviderTest` (7) | passed | 0 |
| `CourierStatusSyncRecoveryTest` (6) | passed | 0 |
| `MultiCourierIntegrationAcceptanceTest` (6) | passed | 0 |
| `ShipLive1CourierContractTest` (6) | passed | 0 |
| `ShippingZonesRatesSettingsTest` (5) | passed | 0 |
| **Total** | **37 passed (172 assertions)** | **0** |

Coverage re-confirmed: create/track mapping; duplicate local booking reject; validation/rate-limit/timeout codes; webhook signature/Bearer; replay/idempotency; polling skip recent/stale; unknown consignment ack without events; unauthorized HTTP blocked even with fake creds; zones/rates + client fee override blocked; readiness never LIVE_VERIFIED / no secret leak.

---

## 5. Shipment integrity findings (mocked)

| Control | Status |
| --- | --- |
| Create → track → status map | **PASS** (mocked) |
| Duplicate booking / duplicate status | **PASS** (idempotent) |
| Invalid webhook → no transition | **PASS** |
| Timeout / retry / backoff classification | **PASS** |
| Polling reconcile without corrupting events | **PASS** |
| Zones/rates server-authoritative | **PASS** |
| Inventory / COD totals untouched by sync/webhook | **PASS** (suite assertions) |
| Credential / phone redaction | **PASS** (code + readiness tests) |
| Real sandbox integrity | **BLOCKED** — not witnessed |

---

## 6. Credentials / HTTPS / data blockers

| Blocker | Exact ops step |
| --- | --- |
| Pathao merchant sandbox account | Obtain Aladdin sandbox; set `PATHAO_CLIENT_ID/SECRET/USERNAME/PASSWORD` server-side |
| Pathao pickup mapping | Set `PATHAO_STORE_ID` and/or city/zone + sender name/phone |
| Pathao webhook secret | Set `PATHAO_WEBHOOK_SECRET`; register HTTPS IPN in panel |
| Steadfast API pair | Set `STEADFAST_API_KEY` / `STEADFAST_SECRET_KEY` / optional `STEADFAST_BASE_URL` |
| Steadfast webhook | Set `STEADFAST_WEBHOOK_TOKEN` (+ optional HMAC require); register HTTPS webhook |
| Steadfast sandbox capability | Confirm with merchant whether portal supports disposable test consignments (**no separate sandbox host in-repo**) |
| Public HTTPS `APP_URL` | TLS terminate; panel-register webhook URLs |
| Authorize flags | Ops sets `PATHAO_LIVE_CALLS_AUTHORIZED` / `STEADFAST_LIVE_CALLS_AUTHORIZED` (or `SHIPPING_LIVE_CALLS_AUTHORIZED`) **only** for witnessed drill — agent must not flip |
| Disposable orders | Staging/isolated DB with throwaway fulfillable orders — **never** shared production MySQL |
| Evidence pack | Sanitized consignment IDs, webhook receipts, sync outcomes → human marks SANDBOX_VERIFIED |

---

## 7. Acceptance checklist

- [x] Audit Pathao / Steadfast readiness without exposing secrets  
- [x] Document Pathao sandbox host vs Steadfast portal-only ambiguity  
- [x] Re-verify mocked lifecycle, webhooks, zones, integrity  
- [x] Classify providers; never mark SANDBOX_VERIFIED from mocks  
- [x] Skip real sandbox when prerequisites missing  
- [ ] Witnessed Pathao sandbox E2E  
- [ ] Witnessed Steadfast sandbox/panel E2E  
- [ ] Public launch  

**SHIP-SANDBOX-E2E:** **BLOCKED** (real sandbox) · mocked **PASS** · **Public launch: NOT READY**

---

## STOP

SHIP-SANDBOX-E2E complete. Do not start the next checkpoint unless requested.
