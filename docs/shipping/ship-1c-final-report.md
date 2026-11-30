# SHIP-1C — Courier Status Sync, Webhook Capability & Failure Recovery

**Date:** 2026-11-22  
**Verdict:** **PASS** (mocked sync / signal-only webhooks / recovery). Live courier API acceptance **BLOCKED**.  
**Public launch:** **NOT READY**

---

## Scope

Reliable Pathao/Steadfast status synchronization on top of SHIP-1B adapters — without rebuilding shipping, mutating COD/inventory from courier payloads, editing `backend/.env`, inventing webhook crypto, or live bookings.

---

## Webhook capability findings

| Provider | Official / verifiable source | Auth | Events / notes | ShopMind posture |
| --- | --- | --- | --- | --- |
| **Pathao** | Official `pathao-eng/courier-woocommerce-plugin` + merchant panel webhook integration | Header `X-PATHAO-Signature` equals shared merchant webhook secret (shared-secret compare, **not** HMAC of body) | Handshake `event=webhook_integration` → HTTP **202** + response header `X-Pathao-Merchant-Webhook-Integration-Secret`. Order payloads include `consignment_id`, `event`, `order_status`, etc. | Endpoint enabled only when `PATHAO_WEBHOOK_SECRET` set. **Signal-only:** never apply payload status; re-fetch via `GET …/orders/{consignment_id}/info`. |
| **Steadfast (Packzy)** | Merchant panel Webhook settings + community SDKs cross-checked against Packzy API docs | `Authorization: Bearer <token>` required. Optional `X-Signature` = HMAC-SHA256(raw body, token) when `STEADFAST_WEBHOOK_REQUIRE_SIGNATURE=true` (off by default — signature recipe is panel-documented but not always present in older packages). `Idempotency-Key` for retries. | Delivery-status style payloads with `consignment_id` / nested data. Status APIs remain authoritative: `status_by_cid` / tracking / invoice. | Endpoint enabled only when `STEADFAST_WEBHOOK_TOKEN` set. **Signal-only** + Idempotency-Key cache dedupe. |

**Primary sync path:** bounded polling (`shipping:sync-tracking` every 10 minutes when `SHIPPING_SYNC_SCHEDULE_ENABLED=true`), not webhook-only reliability.

No invented webhook endpoints, event schemas, or signature algorithms.

---

## Sync / recovery implementation

| Mechanism | Behavior |
| --- | --- |
| `CourierTrackingSyncService::syncDue` | Open Pathao/Steadfast shipments with `provider_shipment_id`; skip terminal statuses (`delivered`/`cancelled`/`returned`/`failed`); skip stale (`updated_at` older than `stale_after_days`, default 45); skip recently synced (`min_interval_minutes`, default 10); batch limit default 50. |
| `ShippingIntegrationService::syncTracking` | Dedupes tracking events by `(status_code, description)`; tracks `last_applied_status_code` / `last_sync_events_added`; clears sync error markers on success. **Does not** change order totals, inventory, or COD collections. |
| Failure recording | `provider_meta.last_sync_error`, `last_sync_error_at`, `sync_failure_count` — shipment remains eligible for later poll. |
| Artisan | `php artisan shipping:sync-tracking [--limit=] [--min-interval=]` |
| Schedule | `everyTenMinutes()->withoutOverlapping()` gated by config. |
| Webhooks | `POST /api/v1/webhooks/shipping/pathao` and `…/steadfast` → resolve consignment → `syncTracking`. Unknown consignments acknowledged (Pathao 202) so panel does not tear down integration. Unauthorized / unconfigured → 401 / 503. |

Sandbox remains default. Live bookings untouched.

---

## Files changed

| Path | Change |
| --- | --- |
| `backend/app/Services/Shipping/CourierTrackingSyncService.php` | **New** — polling + webhook resolution |
| `backend/app/Services/Shipping/ShippingIntegrationService.php` | Harden syncTracking dedupe / meta |
| `backend/app/Http/Controllers/Api/V1/Shipping/ShippingWebhookController.php` | **New** — signal-only Pathao/Steadfast |
| `backend/app/Console/Commands/SyncCourierTrackingCommand.php` | **New** |
| `backend/routes/api.php` | Webhook routes |
| `backend/routes/console.php` | Schedule poll |
| `backend/config/shopmind.php` | Webhook secrets + `shipping_sync` |
| `backend/.env.example` | Documented keys only (no `.env` edit) |
| `backend/tests/Feature/Api/V1/Shipping/CourierStatusSyncRecoveryTest.php` | **New** mocked suite |
| `docs/shipping/ship-1c-final-report.md` | This report |

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `CourierStatusSyncRecoveryTest` | **6 passed** | **0** |
| `MultiCourierIntegrationAcceptanceTest` | **6 passed** | **0** |
| `PathaoShippingProviderTest` + `SteadfastShippingProviderTest` | **14 passed** | **0** |

Covered: Pathao handshake + signal re-fetch (payload “Delivered” ignored until API says In Transit), bad signature / disabled webhook, Steadfast Bearer + Idempotency-Key dedupe, duplicate sync no-op, provider 504 failure meta + recent/stale/terminal skip, unknown consignment ack, inventory/order total unchanged on webhook sync.

---

## Browser verification

| Surface | Result |
| --- | --- |
| Admin Order Detail Register / Sync click-path | **SKIPPED** — admin UI is up (`127.0.0.1:5174`) but no safe **isolated** DB/env for mutations; shared-DB clicks forbidden by SHIP-1C constraints |
| Staff API Register/Sync (mocked tests) | **PASS** (SHIP-1B + SHIP-1C suites) |
| Live Pathao/Steadfast merchant webhooks | **BLOCKED** — secrets/credentials not authorized in this environment |

---

## Remaining blockers

| Blocker | Notes |
| --- | --- |
| Live courier bookings + live status APIs | No authorized credentials / disposable consignments |
| Production webhook secrets | `PATHAO_WEBHOOK_SECRET` / `STEADFAST_WEBHOOK_TOKEN` unset until merchant panel config |
| Admin browser Register/Sync | Needs isolated admin+API+DB before click acceptance |
| Public launch | Payments / live ops still open → **NOT READY** |

---

## Verdict

**PASS** for documented webhook capability + polling recovery under mocked HTTP.  
Live API acceptance remains **BLOCKED**.  
**Public launch: NOT READY**

## STOP

SHIP-1C complete. No deploy. No commit. No `backend/.env` changes. No real courier bookings.
