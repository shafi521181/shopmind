# SHIP-FINAL — Shipping Integration & Acceptance Audit

**Date:** 2026-11-22  
**Mode:** Acceptance only (no new features; no `.env` / shared MySQL / deploy / commit)  
**Isolated DB:** PHPUnit `sqlite` `:memory:` (`backend/phpunit.xml`)  
**Default provider:** **sandbox**  
**Shipping acceptance verdict:** **PASS WITH BLOCKERS** (mocked / isolated)  
**Public launch:** **NOT READY**

---

## 1. Acceptance matrix

| # | Capability | Evidence | Result |
| --- | --- | --- | --- |
| 1 | Migrations / schema (`shipping_methods`, `shipping_zones`, `shipping_zone_rates` + core commerce tables) | `SchemaIntegrityTest` on sqlite memory | **PASS** |
| 2 | Zone matching (district > division > wildcard) | `ShippingZonesRatesSettingsTest` | **PASS** |
| 3 | Method availability / disable | Same suite (`shipping_method_disabled`) | **PASS** |
| 4 | Config fee fallback (no zones) | Same suite (Dhaka 6000 / base 8000; express Dhaka-only) | **PASS** |
| 5 | Server-side checkout fee calc; client amounts ignored | Quote endpoint + `amount_minor` ignored assertions | **PASS** |
| 6 | Admin shipping settings CRUD + `settings.manage` RBAC | Staff Admin OK; non-staff **403** | **PASS** |
| 7 | Conflicting zone rules | `shipping_zone_conflict` | **PASS** |
| 8 | Unknown zone when zones configured | `shipping_zone_unknown` | **PASS** |
| 9 | Provider selection: sandbox default | `MultiCourier` + Pathao/Steadfast unit | **PASS** |
| 10 | Pathao/Steadfast incomplete config → unavailable | Unit + MultiCourier | **PASS** |
| 11 | Mocked register + tracking sync (sandbox / Pathao / Steadfast) | MultiCourier + PaymentCodShippingReturn | **PASS** |
| 12 | Duplicate courier booking prevention | Unit + MultiCourier | **PASS** |
| 13 | Guest order track exposes tracking | MultiCourier | **PASS** |
| 14 | Webhook auth (Pathao signature / Steadfast Bearer) | `CourierStatusSyncRecoveryTest` | **PASS** |
| 15 | Replay / idempotency (Steadfast Idempotency-Key; event dedupe) | Same suite | **PASS** |
| 16 | Polling recovery (`shipping:sync-tracking`, failures, stale/recent skip) | Same suite + command registered | **PASS** |
| 17 | Inventory unchanged on courier register/sync | MultiCourier / webhook sync assertions | **PASS** |
| 18 | Fulfillment allocate→pick→pack→dispatch; reservation integrity | `Com1FulfillmentOperationsTest`, `FulfillmentFlowTest`, `CartCheckoutOrderTest` | **PASS** |
| 19 | COD collect / remittance independent of delivery | `PaymentCodShippingReturnTest` | **PASS** |
| 20 | Storefront tracking URL safety + checkout helpers | Vitest tracking + checkout | **PASS** |
| 21 | Admin Shipping Settings UI + nav wiring | Vitest page + navigation | **PASS** |
| 22 | Admin Order Detail Register/Sync browser E2E | No isolated browser+DB fixtures | **SKIPPED** |
| 23 | Guest track browser E2E | No isolated browser fixtures | **SKIPPED** |
| 24 | Live Pathao/Steadfast bookings / status APIs | No authorized credentials | **BLOCKED** |
| 25 | Live webhook registration with courier panels | Forbidden by rules | **BLOCKED** |
| 26 | Shared/Laragon MySQL migrate of zone tables | Explicitly unauthorized | **SKIPPED** (code ready; DB not migrated here) |

---

## 2. Tests executed (this checkpoint)

### Backend (exit **0**)

| Filter / suite | Passed | Notes |
| --- | --- | --- |
| `PathaoShippingProviderTest` | 7 | Selection, create, track, duplicates, errors |
| `SteadfastShippingProviderTest` | 7 | Same |
| `MultiCourierIntegrationAcceptanceTest` | 6 | Sandbox/Pathao/Steadfast + guest track |
| `CourierStatusSyncRecoveryTest` | 6 | Webhooks, dedupe, polling recovery |
| `ShippingZonesRatesSettingsTest` | 5 | Zones, fallback, admin, quote integrity |
| `PaymentCodShippingReturnTest` | 7 | COD remittance, fictional sandbox track, serviceability |
| `CartCheckoutOrderTest` | 9 | Checkout idempotency, inventory/oversell |
| `Com1FulfillmentOperationsTest` | 8 | Confirm/allocate/pick/COD/returns |
| `FulfillmentFlowTest` | 1 | Allocate→dispatch path |
| `SchemaIntegrityTest` | 8 | Includes shipping zone tables |

**Combined backend focused run: 64 passed (510 assertions), exit 0.**

### Storefront (exit **0**)

| Suite | Passed |
| --- | --- |
| `tracking-status.test.ts` | 3 |
| `tracking.test.ts` | 2 |
| `checkout.test.ts` | 2 |

**7 passed, exit 0.**

### Admin (exit **0**)

| Suite | Passed |
| --- | --- |
| `navigation.test.ts` | 43 |
| `ShippingSettingsPage.test.tsx` | 1 |

**44 passed, exit 0.**

### Runtime smoke (non-mutating)

| Check | Result |
| --- | --- |
| `php artisan shipping:sync-tracking` registered | **PASS** |
| Schedule includes `shipping:sync-tracking` (gated by config) | **PASS** |
| Shipping routes loadable via artisan | **PASS** (list command exercised) |

---

## 3. Browser E2E

| Flow | Result | Reason |
| --- | --- | --- |
| Admin Order Detail → Register / Sync | **SKIPPED** | No isolated admin+API+DB; shared MySQL mutations forbidden |
| Admin Shipping Settings click CRUD | **SKIPPED** | Same; zone tables may be absent on shared MySQL until authorized migrate |
| Storefront guest track UI | **SKIPPED** | No isolated browser fixtures |
| Live courier panel webhook wiring | **BLOCKED** | Credentials / live registration disallowed |

API-level Register/Sync/guest track remain **PASS** under mocked Http + sqlite.

---

## 4. Confirmed defects / fixes

| Item | Status |
| --- | --- |
| Confirmed shipping-scope defects found this audit | **None** |
| Code fixes applied in SHIP-FINAL | **None** (acceptance-only) |

Prior SHIP-1B/1C/1D behaviors re-verified green.

---

## 5. Remaining production blockers

| Blocker | Impact |
| --- | --- |
| Live Pathao/Steadfast credentials + disposable bookings | Live courier acceptance **BLOCKED** |
| Authorized migrate of zone tables on target MySQL | Admin Shipping Settings against Laragon shared DB not exercised |
| Production webhook secrets (`PATHAO_WEBHOOK_SECRET`, `STEADFAST_WEBHOOK_TOKEN`) | Push status not live until configured |
| Isolated browser E2E harness | Admin/storefront click-paths remain **SKIPPED** |
| Live payment gateways (COM chain) | Independent launch blocker |
| Product weight/class-driven fees | Still unused by quote engine (known deferral) |

---

## 6. Integrity summary

| Domain | Verdict |
| --- | --- |
| Shipping fees (server-authoritative) | **PASS** |
| Inventory reservation / oversell guards | **PASS** |
| Fulfillment state machine | **PASS** |
| COD collect/remittance independence | **PASS** |
| Courier adapters (mocked) | **PASS** |
| Status sync + webhooks (mocked) | **PASS** |
| Zones/admin settings (isolated) | **PASS** |

Sandbox remains default; no real bookings; no payment calls; no shared DB writes; no `.env` edits.

---

## 7. Verdict

**Shipping acceptance: PASS WITH BLOCKERS** — full mocked/isolated shipping stack accepted.  
Live courier, live webhooks, shared-DB admin browser, and live payments remain open.

**Public launch: NOT READY**

## STOP

SHIP-FINAL complete. Single deliverable: this file. No deploy. No commit.
