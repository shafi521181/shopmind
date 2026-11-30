# SHIP-1B — Multi-Courier Integration Acceptance

**Date:** 2026-11-22  
**Verdict:** **PASS** (mocked multi-courier workflow). Live courier bookings **BLOCKED**.  
**Public launch:** **NOT READY**

---

## Scope

Acceptance of Sandbox, Pathao, and Steadfast through existing `ShippingProviderManager`, `ShippingIntegrationService`, staff shipment routes, and guest track — without new APIs, webhooks, zones, checkout quote changes, COD finance changes, shared DB mutations, or `backend/.env` edits.

---

## Provider integration results

| Check | Sandbox | Pathao | Steadfast |
| --- | --- | --- | --- |
| Manager selection | Default driver | Enabled+creds → adapter | Enabled+keys → adapter |
| Incomplete config | n/a | 503 `shipping_provider_unavailable` | 503 `shipping_provider_unavailable` |
| Register (mocked/staff) | Tracking # + sandbox URL | `consignment_id` as tracking; URL null | `tracking_code` + optional `tracking_link` |
| Sync status | Fictional events labeled | Mapped (`in_transit`, etc.) | Mapped (`delivered`, etc.) |
| Duplicate register | 422 `duplicate_courier_booking` | Same | Local guard + invoice uniqueness |
| Timeout / auth / malformed | Sandbox N/A | 401 retry then success | 401 + malformed create codes |
| Inventory on register | Unchanged | Unchanged | Unchanged |

Default remains **sandbox**.

---

## Browser / API verification

| Surface | Result |
| --- | --- |
| Staff `POST /api/v1/staff/shipments/{id}/register` (+ optional `provider`) | **PASS** (sandbox + steadfast explicit) |
| Staff `POST .../sync-tracking` | **PASS** (sandbox fictional; live adapters mocked) |
| Guest `POST /api/v1/orders/track` | **PASS** — tracking number/url/events returned for guest phone verify |
| Admin Order Detail Register/Sync | **PARTIAL** — wired in `OrderDetailPage.tsx` → `registerShipment` / `syncShipmentTracking`; no Playwright click run this checkpoint |
| Storefront `safeTrackingUrl` / recorded events | **PASS** (Vitest) |
| COD remittance independence | **PASS** — existing COD remittance feature test still green |
| Real Pathao/Steadfast merchant API bookings | **BLOCKED** — awaiting authorized credentials + safe disposable bookings |

---

## Tests (targeted)

| Suite | Result | Exit |
| --- | --- | --- |
| `MultiCourierIntegrationAcceptanceTest` | **6 passed** | **0** |
| `PathaoShippingProviderTest` | **7 passed** | **0** |
| `SteadfastShippingProviderTest` | **7 passed** | **0** |
| Sandbox shipping fictional + COD remittance | **2 passed** | **0** |
| Combined backend filter | **22 passed** (103 assertions) | **0** |
| Storefront `tracking-status.test.ts` | **3 passed** | **0** |
| Admin `navigation.test.ts` | **43 passed** | **0** |

New file: `backend/tests/Feature/Api/V1/Shipping/MultiCourierIntegrationAcceptanceTest.php`.

---

## Remaining blockers

| Blocker | Notes |
| --- | --- |
| Live courier acceptance | No authorized Pathao/Steadfast credentials or safe test bookings |
| Admin browser click-path | Not re-run under Playwright in SHIP-1B |
| Webhooks / zone admin | Explicitly out of scope |
| Live payments | Still open; launch remains blocked |

---

## STOP

SHIP-1B complete. No deploy. No commit. Real API acceptance remains **BLOCKED** until credentials and safe bookings are authorized.
