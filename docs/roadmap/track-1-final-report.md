# TRACK-1 — GA4 + Meta Pixel / Conversions API

**Date:** 2026-11-23  
**Mode:** Consent-aware measurement with **mock transport only** (no live GA4/Meta calls, no `.env` edits, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

GA4 ecommerce + Meta Pixel/CAPI equivalents are implemented with shared `event_id` deduplication, consent gates, purchase rules (COD on confirmation; online on verified capture), sanitized delivery logs, and Admin readiness UI that never shows secrets. **Live provider verification is documented but not executed.**

---

## Audit

| Item | Finding |
| --- | --- |
| Prior GA4 / Meta code | **MISSING** (ROADMAP-0 / CRED-0) |
| Consent foundation | Reused `ConsentService` + new `analytics` / `advertising` purposes |
| Commerce hooks | Checkout COD confirm + `PaymentService` capture |

---

## Implemented

- Browser events: `view_item`, `view_item_list`, `select_item`, `add_to_cart`, `begin_checkout` (consent-gated; server ack via mock)
- Purchase: once per order via stable `event_id = sha256(purchase\|order_number)`; Meta browser + CAPI share the same id
- COD purchase on order confirmation; online only after payment captured (COD collection does not re-fire)
- Consent: storefront banner + checkout snapshot + CRM consent records
- Mock transport default (`TRACKING_TRANSPORT=mock`); delivery logs with idempotency + retries counter
- Admin `/admin/settings/tracking` readiness + env name checklist (no secret values)
- Public config returns measurement/pixel IDs only

---

## Credential requirements (live — not configured this checkpoint)

| Env name | Purpose |
| --- | --- |
| `GA4_MEASUREMENT_ID` | Public GA4 stream id |
| `GA4_API_SECRET` | Measurement Protocol secret (server only) |
| `META_PIXEL_ID` | Public Pixel id |
| `META_CAPI_ACCESS_TOKEN` | CAPI token (server only) |
| `META_CAPI_TEST_EVENT_CODE` | Optional Meta test events |
| `TRACKING_TRANSPORT` | `mock` (default) → `live` only after credentials + HTTPS |

### Live verification steps

1. Keep `TRACKING_TRANSPORT=mock` until secrets exist in server env (never in Admin UI / frontend).
2. Grant analytics + advertising consent on storefront; place sandbox COD + captured online payment.
3. Confirm one GA4 + one Meta CAPI delivery log per `order_number`; matching `event_id`.
4. Switch to `live` on a non-prod host; verify GA4 DebugView + Meta Test Events.
5. Re-check logs contain no emails/phones/tokens.

---

## Files (primary)

**Backend:** migration `tracking_delivery_logs`; `Services/Tracking/*`; public + staff controllers; `CheckoutService` / `PaymentService` hooks; `shopmind.php` tracking + consent purposes; `Track1MeasurementTest.php`

**Storefront:** consent + browser helpers; `TrackingProvider` / `ConsentBanner`; checkout + PDP hooks; `tracking-api.ts`

**Admin:** `TrackingSettingsPage`, service, route, nav, layout link

**Docs:** `docs/roadmap/track-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `Track1MeasurementTest` (5) | **39 assertions passed** | **0** |
| Storefront `consent.test.ts` (2) | **passed** | **0** |
| Admin `TrackingSettingsPage.test.tsx` (1) | **passed** | **0** |

Browser E2E: **SKIPPED**

---

## Consent & purchase deduplication

- No consent → delivery `skipped` (`consent_*_required`); browser tags not loaded until decision
- COD with consent → 2 sent logs (ga4 + meta_capi); re-emit / payment_captured on COD → still 2
- Online pending → no purchase; paid → emits once

---

## Mocked vs live

| Mode | Status |
| --- | --- |
| Mock transport | **PASS** (default) |
| Live GA4 / Meta HTTP | **NOT RUN** / blocked on credentials + `TRACKING_TRANSPORT=live` |

---

## Remaining blockers

- Real GA4/Meta credentials and HTTPS installability verification
- Live transport HTTP client intentionally unwired until ops enable live mode
- Listing/select_item wiring is API-ready; not every catalog surface emits yet
- Queue/Redis not required (sync mock dispatch)

---

## Status

**PASS** · **Public launch: NOT READY**

## STOP

TRACK-1 complete.
