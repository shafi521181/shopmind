# TRACK-LIVE-1 — GA4 & Meta CAPI Live-capable Transport

**Date:** 2026-11-23  
**Mode:** Live HTTP adapters implemented; **mock remains default**; no real GA4/Meta calls in tests; no `.env` edits; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Production-shaped GA4 Measurement Protocol and Meta Conversions API clients are wired behind an explicit live gate. Existing consent, purchase rules, shared `event_id` deduplication, sanitization and Admin readiness are reused. **Live provider delivery remains UNVERIFIED.**

---

## Audit (reuse)

| Layer | Finding |
| --- | --- |
| TRACK-1 | Mock transport, dispatcher idempotency, consent gate, payload builder, purchase hooks |
| CRED-0 | GA4/CAPI credentials listed; live verification not done |
| Gap | Live HTTP clients were intentionally unwired |

---

## Implemented

1. **GA4 MP client** — validates `client_id` / events / purchase currency+value; POST to MP collect with server-only `api_secret`; timeout + retries + backoff; 4xx (except 429) not retried.
2. **Meta CAPI client** — validates `event_name`, `event_time`, `event_id`, `action_source`, Purchase currency+value; Bearer token; optional test_event_code; same retry policy.
3. **Live transport + factory** — live only when `TRACKING_TRANSPORT=live` **and** `TRACKING_LIVE_CALLS_AUTHORIZED=true`; otherwise mock (default).
4. **Dispatcher** — uses factory; keeps idempotent `sent`/`skipped`; redacts tokens/secrets/PII keys in logs.
5. **Admin readiness** — states: `mocked` / `configured` / `authorized` / `live_verified` (never true yet); `accuracy_status=UNVERIFIED`; no secrets returned.
6. **Listing events** — `view_item` on PDP; `view_item_list` + `select_item` on shop catalog cards.

---

## Files (primary)

**Backend:** `Ga4MeasurementProtocolClient`, `MetaConversionsApiClient`, `LiveTrackingTransport`, `TrackingTransportFactory`; updated `TrackingDispatcher`, `TrackingSettingsService`, `shopmind.tracking`; `TrackLive1TransportTest`

**Storefront:** `PurchasePanel` view_item; `ShopCatalogyView` / `CatalogyProductCard` list/select

**Admin:** Tracking settings UI + types + test

**Docs:** `docs/roadmap/track-live-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `TrackLive1TransportTest` (8) | **51 assertions passed** | **0** |
| `Track1MeasurementTest` (5) | **passed** | **0** |
| Admin `TrackingSettingsPage.test.tsx` (1) | **passed** | **0** |

No real provider HTTP; `Http::fake` only. Full regression: **not run**.

---

## Consent / deduplication

| Check | Result |
| --- | --- |
| Consent skip reason preserved | PASS (TRACK-1 + LIVE dispatcher) |
| Shared purchase `event_id` GA4 + Meta | PASS |
| Idempotent re-dispatch | PASS |
| Secrets absent from public/admin JSON | PASS |

---

## Mock vs live

| Mode | Status |
| --- | --- |
| Mock (default) | **PASS** |
| Live adapters (authorized + faked HTTP) | **PASS** (contract-shaped) |
| Live delivery against real GA4/Meta | **UNVERIFIED** / not run |

---

## Remaining blockers

- Real credentials + HTTPS host verification
- Ops must set `TRACKING_LIVE_CALLS_AUTHORIZED` + `TRACKING_TRANSPORT=live` then validate DebugView / Test Events
- `live_verified` remains false until sign-off
- Queue/async delivery optional later

**Public launch: NOT READY**
