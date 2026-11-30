# TRACK-LIVE-VERIFY — GA4 & Meta CAPI Verification Readiness

**Date:** 2026-11-23  
**Mode:** Verification readiness only (mocked HTTP; no `.env` edits; no shared MySQL; no real GA4/Meta; no deploy/commit)  
**Builds on:** TRACK-1, TRACK-LIVE-1  
**Verdict:** **PASS** (mocked contracts + readiness) / live provider delivery **BLOCKED**  
**Public launch:** **NOT READY**

---

## 1. Provider verification results

| Check | GA4 MP | Meta CAPI |
| --- | --- | --- |
| Payload contract (mocked HTTP) | **PASS** | **PASS** |
| Purchase currency **BDT** + value + ids | **PASS** (enforced) | **PASS** (enforced) |
| Shared `event_id` (browser/server dedupe) | **PASS** | **PASS** |
| Consent before dispatch | **PASS** (analytics) | **PASS** (advertising) |
| Purchase eligibility (COD confirm / online capture) | **PASS** | **PASS** |
| Idempotent re-dispatch | **PASS** | **PASS** |
| Timeout retry / 4xx no-retry | **PASS** | **PASS** |
| Unauthorized live HTTP blocked | **PASS** | **PASS** |
| Secrets / raw PII redacted or rejected | **PASS** | **PASS** (hashed `external_id` only) |
| Real DebugView / Test Events | **BLOCKED** | **BLOCKED** |
| `LIVE_VERIFIED` | **false** (never auto) | **false** |

---

## 2. Implemented fixes (this checkpoint)

1. **`TrackingProviderReadinessService`** — MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED; event coverage; blockers; production checklist.
2. **Admin overview** — embeds verification report; `live_verified_claim` always false; channel readiness uppercase.
3. **GA4 client** — live-auth gate; purchase requires BDT + `transaction_id`.
4. **Meta client** — live-auth gate; Purchase BDT; reject raw PII keys; `external_id` must be SHA-256 hex.
5. **Admin Tracking UI** — readiness badges + blockers; never secrets.
6. **Focused tests** — `TrackLiveVerifyTest`.

---

## 3. Files changed

- `backend/app/Services/Tracking/TrackingProviderReadinessService.php` (new)
- `backend/app/Services/Tracking/TrackingSettingsService.php`
- `backend/app/Services/Tracking/Transports/Ga4MeasurementProtocolClient.php`
- `backend/app/Services/Tracking/Transports/MetaConversionsApiClient.php`
- `backend/tests/Feature/Api/V1/Tracking/TrackLiveVerifyTest.php` (new)
- `backend/tests/Feature/Api/V1/Tracking/TrackLive1TransportTest.php` (readiness assertions)
- `admin/src/services/tracking-settings.ts`
- `admin/src/features/admin/TrackingSettingsPage.tsx` (+ test)
- `docs/roadmap/track-live-verify-final-report.md`

---

## 4. Tests (exit codes)

| Suite | Result | Exit |
| --- | --- | --- |
| `TrackLiveVerifyTest` + `TrackLive1TransportTest` + `Track1MeasurementTest` | **21 passed** (137 assertions) | **0** |
| Admin `TrackingSettingsPage.test.tsx` | **1 passed** | **0** |

No real GA4/Meta HTTP.

---

## 5. Consent / deduplication

| Control | Status |
| --- | --- |
| Analytics consent → GA4 | Enforced (`consent_analytics_required`) |
| Advertising consent → Meta | Enforced (`consent_advertising_required`) |
| Purchase `event_id` = `sha256(purchase\|{order_number})` shared | Enforced |
| Delivery log idempotency `channel\|event\|event_id` | Enforced (sent/skipped never duplicate) |
| COD collection / re-emit does not double purchase | Enforced |

---

## 6. Event coverage gaps

| Event | Status |
| --- | --- |
| view_item / view_item_list / select_item / add_to_cart / begin_checkout / purchase | **Implemented** |
| add_payment_info | **Not wired** (optional funnel gap) |
| refund | **Not wired** (optional post-purchase gap) |

---

## 7. Credential & HTTPS setup (exact)

| Env name | Role |
| --- | --- |
| `GA4_MEASUREMENT_ID` | Public stream id |
| `GA4_API_SECRET` | Measurement Protocol secret (server only) |
| `GA4_MP_ENDPOINT` | Optional MP URL override |
| `META_PIXEL_ID` | Public Pixel id |
| `META_CAPI_ACCESS_TOKEN` | CAPI token (server only) |
| `META_CAPI_TEST_EVENT_CODE` | Meta Test Events |
| `TRACKING_TRANSPORT` | `mock` (default) → `live` only for authorized drill |
| `TRACKING_LIVE_CALLS_AUTHORIZED` | Must be `true` for live HTTP |
| `APP_URL` | **HTTPS** required for production Pixel/consent trust |

Never place secrets in Admin UI, `NEXT_PUBLIC_*`, or Vite.

---

## 8. Production verification checklist

1. Load credentials in server env; keep transport=mock until ready.  
2. Confirm HTTPS `APP_URL` + storefront consent banner.  
3. Sandbox COD (confirm) + online (captured) with analytics+ads consent.  
4. Delivery logs: one GA4 + one Meta purchase per `order_number`; identical `event_id`.  
5. Enable `TRACKING_LIVE_CALLS_AUTHORIZED` + `TRACKING_TRANSPORT=live` on non-prod.  
6. **GA4 DebugView:** purchase, BDT value, `transaction_id`, `event_id`.  
7. **Meta Test Events:** Purchase with same `event_id` as Pixel; hashed `external_id` only.  
8. Re-dispatch / COD collection → no duplicate `sent` rows.  
9. Confirm logs/Admin JSON have no secrets/PII.  
10. Ops sign-off required before any **LIVE_VERIFIED** claim (app never auto-sets it).

---

## 9. Mock vs live acceptance

| Mode | Status |
| --- | --- |
| Mocked contracts + readiness | **PASS** |
| Live GA4/Meta delivery | **BLOCKED** (credentials / auth / HTTPS / witnessed evidence) |
| LIVE_VERIFIED | **false** |

**Remaining blockers:** missing/unauthorized credentials; HTTPS; DebugView/Test Events not witnessed; optional add_payment_info/refund unwired.

**TRACK-LIVE-VERIFY:** **PASS** (mocked) · Live: **BLOCKED** · **Public launch: NOT READY**

STOP after TRACK-LIVE-VERIFY.
