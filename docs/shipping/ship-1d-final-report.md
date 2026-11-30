# SHIP-1D — Shipping Zones, Delivery Rates & Admin Settings

**Date:** 2026-11-22  
**Verdict:** **PASS** (zones/rates + admin settings + checkout quote on isolated SQLite fixtures).  
**Public launch:** **NOT READY**

---

## Scope

Admin-managed shipping zones, methods, and delivery rates on top of existing `ShippingQuoteService` / checkout quote API — without touching Pathao/Steadfast adapters/webhooks, COD, inventory, payments, `backend/.env`, shared MySQL, deploy, or commit.

---

## Implemented features

| Feature | Behavior |
| --- | --- |
| Schema | `shipping_methods`, `shipping_zones`, `shipping_zone_rates` (minimal) |
| Method toggles | `standard` / `express` enable/disable via DB rows; labels reusable from config |
| Zone matching | Deterministic: **district > division > wildcard**, then higher `priority`, then lower `id` |
| Rate rules | Per-zone `method_code` + `amount_minor` + `enabled`; duplicate match rules rejected (`shipping_zone_conflict`) |
| Config fallback | **No enabled zones** → existing `commerce.shipping_methods` fees (Dhaka vs base; express Dhaka-only) |
| Unknown zone | Enabled zones exist but none match → `422 shipping_zone_unknown` |
| Disabled method / rate | `shipping_method_disabled` / omitted from `availableMethods` |
| Checkout authority | `POST /checkout/shipping-quote` and checkout start/submit still compute fees server-side; client `amount_minor` ignored |
| Admin UI | `/admin/settings/shipping` — methods, zones, rates, quote preview; nav `system-shipping` now **functional** |
| Staff API | Under `settings.manage`: overview, methods upsert, zone CRUD, rate sync, quote preview |

Courier register/sync/webhooks unchanged.

---

## Files changed

| Path | Change |
| --- | --- |
| `backend/database/migrations/2026_11_22_150000_create_shipping_zone_tables.php` | **New** |
| `backend/app/Models/ShippingMethod.php` | **New** |
| `backend/app/Models/ShippingZone.php` | **New** |
| `backend/app/Models/ShippingZoneRate.php` | **New** |
| `backend/app/Services/Commerce/ShippingQuoteService.php` | Zone-aware quote + config fallback |
| `backend/app/Http/Controllers/Api/V1/Shipping/ShippingSettingsAdminController.php` | **New** |
| `backend/routes/api.php` | Staff shipping settings routes |
| `backend/tests/Feature/Api/V1/Shipping/ShippingZonesRatesSettingsTest.php` | **New** |
| `backend/tests/Feature/Database/SchemaIntegrityTest.php` | New tables listed |
| `admin/src/services/shipping-settings.ts` | **New** |
| `admin/src/features/admin/ShippingSettingsPage.tsx` (+ `.test.tsx`) | **New** |
| `admin/src/features/admin/AdminSettingsLayout.tsx` | Subnav link |
| `admin/src/routes/index.tsx` | Route |
| `admin/src/config/navigation.ts` + `navigation.test.ts` | Wire Shipping Settings |
| `docs/shipping/ship-1d-final-report.md` | This report |

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `ShippingZonesRatesSettingsTest` | **5 passed** (26 assertions) | **0** |
| `SchemaIntegrityTest` | **8 passed** | **0** |
| Admin `navigation.test.ts` + `ShippingSettingsPage.test.tsx` | **44 passed** | **0** |

Covered: config fallback, district-over-division matching, unknown zone, disabled method, zone conflict, admin CRUD + RBAC forbid for non-staff, checkout quote ignores client fee fields.

---

## Checkout / admin verification

| Check | Result |
| --- | --- |
| Checkout quote (isolated PHPUnit SQLite) | **PASS** — zone rates returned; client amounts ignored |
| Admin Shipping Settings UI (Vitest) | **PASS** — renders methods + fallback badge |
| Admin browser against shared MySQL | **SKIPPED** — no isolated app DB; would require migrating shared MySQL (forbidden mutating shared data / no `.env` change) |
| Live courier / payments | **BLOCKED** (out of scope) |

---

## Remaining blockers

| Blocker | Notes |
| --- | --- |
| Shared/local MySQL migrate | New tables exist in code; apply migration only in an authorized/isolated DB before using Admin UI against Laragon MySQL |
| Live courier + payments | Still open → launch blocked |
| Product weight/class-driven fees | Still unused by quote engine (SHIP-0 deferral) |

---

## Verdict

**PASS** for SHIP-1D mocked/isolated acceptance.  
**Public launch: NOT READY**

## STOP

SHIP-1D complete. No deploy. No commit. No `backend/.env` edits. No shared MySQL mutations. No courier adapter changes.
