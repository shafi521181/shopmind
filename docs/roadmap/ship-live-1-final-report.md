# SHIP-LIVE-1 — Courier Provider Readiness & Contract Verification

**Date:** 2026-11-23  
**Mode:** Mocked HTTP contract verification only (no `.env` edits, no shared MySQL, no live courier calls, no deploy/commit)  
**Isolated DB:** PHPUnit `sqlite` `:memory:`  
**Default provider:** **sandbox**  
**Verdict:** **PASS** (mocked contracts) / live sandbox **BLOCKED**  
**Public launch:** **NOT READY**

---

## 1. Provider contract status

| Provider | Mocked create / track | Rejection / duplicate | Timeout / retry | Webhook auth + replay | Readiness state (typical local) | Live E2E |
| --- | --- | --- | --- | --- | --- | --- |
| **Sandbox** | PASS (fictional) | N/A | N/A | N/A | **MOCKED** | N/A |
| **Pathao** | PASS (`Http::fake`) | PASS (`duplicate_courier_booking` / validation) | PASS (`pathao_timeout`, 429 backoff) | PASS (signature + Idempotency-Key / fingerprint) | CONFIGURED or AUTHORIZED (never LIVE_VERIFIED) | **BLOCKED** |
| **Steadfast** | PASS (`Http::fake`) | PASS (invoice duplicate) | PASS (`steadfast_timeout`, 429 backoff) | PASS (Bearer + optional HMAC + Idempotency-Key) | CONFIGURED or AUTHORIZED (never LIVE_VERIFIED) | **BLOCKED** |

Checkout shipping rates / zones remain config-driven; courier booking is fulfillment-side only. Real shipment creation stays gated by `SHIPPING_LIVE_CALLS_AUTHORIZED` / `PATHAO_LIVE_CALLS_AUTHORIZED` / `STEADFAST_LIVE_CALLS_AUTHORIZED` (all default false).

---

## 2. Implemented fixes (this checkpoint)

1. **HTTP authorization gate** — `CourierProviderReadinessService::assertHttpAuthorized()` on Pathao + Steadfast clients; unauthorized → `shipping_live_calls_not_authorized` (no outbound HTTP).
2. **Bounded timeout + retry/backoff** — `timeout_seconds`, `max_attempts`, `retry_backoff_ms` for both clients; connection failures and 429 retried; safe domain error codes.
3. **PII / secret redaction** — tokens, passwords, phones redacted in exception payloads; timeout logs omit credentials/PII.
4. **Pathao webhook replay** — Idempotency-Key or `event|consignment|updated_at` fingerprint cache (24h); invalid signature → 401.
5. **Tracking event dedupe** (existing) — status/description + `last_applied_status_code` prevent duplicate transitions on sync/webhook refetch.
6. **Admin readiness** — `GET /api/v1/staff/shipping/readiness` + overview embed; states **MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED** (`live_verified` always false until human E2E).
7. **Admin Shipping Settings UI** — courier readiness panel (no secrets).

COD collection / order totals / inventory are not mutated by tracking sync or webhooks.

---

## 3. Files changed

| Area | Path |
| --- | --- |
| Config | `backend/config/shopmind.php` (`live_calls_authorized`, `max_attempts`, `retry_backoff_ms`) |
| Service | `backend/app/Services/Shipping/CourierProviderReadinessService.php` |
| Clients | `backend/app/Services/Shipping/Providers/Pathao/PathaoClient.php`, `.../Steadfast/SteadfastClient.php` |
| Webhook | `backend/app/Http/Controllers/Api/V1/Shipping/ShippingWebhookController.php` |
| Admin API | `backend/app/Http/Controllers/Api/V1/Shipping/ShippingSettingsAdminController.php`, `backend/routes/api.php` |
| Admin UI | `admin/src/services/shipping-settings.ts`, `admin/src/features/admin/ShippingSettingsPage.tsx` (+ test) |
| Tests | `ShipLive1CourierContractTest.php`; Pathao/Steadfast/MultiCourier/CourierStatusSync test authorize flags |
| Report | `docs/roadmap/ship-live-1-final-report.md` |

---

## 4. Tests (exit codes)

| Suite | Result | Exit |
| --- | --- | --- |
| `ShipLive1CourierContractTest` + Pathao/Steadfast unit + `CourierStatusSyncRecoveryTest` + `MultiCourierIntegrationAcceptanceTest` | **32 passed** (146 assertions) | **0** |
| `ShippingZonesRatesSettingsTest` | **5 passed** | **0** |
| Admin `ShippingSettingsPage.test.tsx` | **1 passed** | **0** |

---

## 5. Mock vs live verification

| Layer | Status |
| --- | --- |
| Isolated `Http::fake` contract tests | **PASS** |
| Merchant sandbox booking / status API | **BLOCKED** (no authorized credentials / live flag) |
| Live production courier | **BLOCKED** |
| `LIVE_VERIFIED` | **false** (never auto-set) |

---

## 6. Merchant onboarding (credentials, pickup, webhooks, HTTPS)

### Pathao

1. Obtain Aladdin merchant sandbox: `PATHAO_CLIENT_ID`, `PATHAO_CLIENT_SECRET`, `PATHAO_USERNAME`, `PATHAO_PASSWORD`.
2. Map pickup: `PATHAO_STORE_ID` and/or `PATHAO_DEFAULT_CITY_ID` + `PATHAO_DEFAULT_ZONE_ID`; set `PATHAO_SENDER_NAME` / `PATHAO_SENDER_PHONE` (11-digit BD).
3. Public **HTTPS** `APP_URL` → webhook `POST /api/v1/webhooks/shipping/pathao` with `PATHAO_WEBHOOK_SECRET` as `X-PATHAO-Signature`.
4. Keep `PATHAO_SANDBOX=true` until production go-live. Set `PATHAO_LIVE_CALLS_AUTHORIZED=true` (or `SHIPPING_LIVE_CALLS_AUTHORIZED`) **only** for a witnessed drill.

### Steadfast / Packzy

1. Merchant API pair: `STEADFAST_API_KEY`, `STEADFAST_SECRET_KEY`, `STEADFAST_BASE_URL` (default Packzy portal).
2. Webhook: HTTPS `POST /api/v1/webhooks/shipping/steadfast` with `Authorization: Bearer {STEADFAST_WEBHOOK_TOKEN}`; optional `STEADFAST_WEBHOOK_REQUIRE_SIGNATURE` + `X-Signature` HMAC.
3. Authorize HTTP only via `STEADFAST_LIVE_CALLS_AUTHORIZED` / global shipping flag for sandbox drills.

### Shared rules

- Secrets **only** in server env — never `NEXT_PUBLIC_*` / Vite.
- Checkout zone rates unchanged by courier readiness.
- Real create/cancel/pickup requests remain disabled until AUTHORIZED + human LIVE_VERIFIED evidence.

---

## 7. Credential & webhook blockers (current)

- Local/default: Pathao/Steadfast credentials often absent → readiness below CONFIGURED; webhooks disabled when secrets empty.
- Even when CONFIGURED: `*_LIVE_CALLS_AUTHORIZED` false → HTTP blocked; state stays CONFIGURED.
- No witnessed sandbox E2E → **LIVE_VERIFIED** blocked.
- HTTPS public URL required for courier panel webhook registration.

---

## 8. Acceptance checklist

| Criterion | Result |
| --- | --- |
| Both courier contracts pass mocked tests | **PASS** |
| No duplicate shipment creation / status updates | **PASS** |
| Invalid webhooks fail safely | **PASS** |
| Shipping rates / checkout unchanged | **PASS** |
| Real sandbox/live verification | **BLOCKED** until authorized |

**SHIP-LIVE-1:** **PASS** (mocked) · Live: **BLOCKED** · **Public launch: NOT READY**

STOP after SHIP-LIVE-1.
