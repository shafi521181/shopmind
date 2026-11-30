# SHIP-0 — Shipping & Courier Gap Audit

**Date:** 2026-11-22  
**Mode:** READ-ONLY (no code, DB, `.env`, deploy, or commit changes)  
**Baseline:** COM-2B `ACCEPT WITH PARTIALS`; live courier / shipping product **NOT TESTED**; public launch **NOT READY** (`docs/commerce/com-2b-final-report.md`).

---

## 1. Existing capabilities

### Checkout quotes & delivery charges

| Piece | Evidence | Status |
| --- | --- | --- |
| Config methods `standard` / `express` | `backend/config/shopmind.php` → `commerce.shipping_methods` | **Implemented** |
| Quote engine (division eligibility; Dhaka vs base minor amounts) | `ShippingQuoteService` | **Implemented** |
| `POST /api/v1/checkout/shipping-quote` | `CheckoutController` + routes | **Implemented** |
| Storefront live checkout radios | `storefront/.../LiveCheckoutView.tsx` + `liveQuoteShipping` | **Implemented** |
| Order shipping method / amount snapshots | Checkout / order tables (Phase 16–17) | **Implemented** |

Quotes do **not** call courier rate APIs. Amounts are config integers (e.g. standard Dhaka 6000 minor / base 8000).

### Address / serviceability

| Piece | Status |
| --- | --- |
| Checkout address fields (division, district, line, etc.) | **Implemented** (checkout + `Address` model) |
| Division eligibility for methods / COD | **Implemented** (config lists) |
| Deep address validation (postcode DB, thana GIS, courier coverage API) | **Missing / unverified** beyond required fields + division rules |
| `GET /api/v1/shipping/serviceability` | **Implemented** via `ShippingIntegrationService` (provider-backed; live providers unavailable) |

### Fulfillment & shipments (internal)

| Piece | Evidence | Status |
| --- | --- | --- |
| Models `Shipment`, `ShipmentPackage`, `ShipmentItem`, `TrackingEvent` | `backend/app/Models/*` | **Implemented** |
| Allocate → pick → pack → dispatch → deliver | `FulfillmentService` + staff order routes | **Implemented** (COM-2A/2B exercised with manual/`pathao` carrier strings) |
| Shipping status enum | `ShippingStatus` | **Implemented** |
| Admin actions on **Order detail** | `admin/.../OrderDetailPage.tsx` | **Implemented** |
| Guest / recorded tracking UI | `LiveOrderTrack.tsx`, `POST /api/v1/orders/track` | **Implemented** |

### Courier integration surface

| Piece | Evidence | Status |
| --- | --- | --- |
| `ShippingProvider` contract | `Services/Shipping/Contracts` | **Implemented** |
| `ShippingProviderManager` | sandbox only; `pathao`/`steadfast` → 503 `shipping_provider_unavailable` | **Partial** |
| `SandboxShippingProvider` | Fictional tracking labeled sandbox | **Implemented** |
| Staff register / sync-tracking | `ShippingController` + Order detail | **Implemented** (sandbox path) |
| COD collect + remittance by `courier_code` | `CodService` / finance UI | **Implemented** (manual accounting; not live courier payout) |

### Product PIM (unused by quotes)

`shipping_class`, `package_weight_grams` exist on products (**Partial / unused** by `ShippingQuoteService`).

---

## 2. Missing / partial / unverified

| Capability | Class |
| --- | --- |
| Live Pathao adapter class | **Missing** |
| Live Steadfast adapter class | **Missing** |
| Shipping inbound webhooks | **Missing** (no shipping webhook routes in `api.php`) |
| DB shipping zones / rate tables / admin CRUD | **Missing** |
| Admin **Shipments & Tracking** list | **Missing** (`navigation.ts` `mapping: "missing"`) |
| Admin **Shipping Settings** | **Missing** (same) |
| Courier-native rate shopping at checkout | **Missing** |
| Product weight/class-driven fees | **Partial** (fields exist; quote ignores them) |
| District/thana-level zone matrix | **Missing** |
| Live booking + real tracking | **Unverified / out of scope** until adapters + credentials |
| Env credentials alone enabling live ship | **Unverified as sufficient** — manager still throws 503 without classes |

---

## 3. External dependencies & credentials

From `backend/.env.example` and `config/shopmind.php` (**examples only**; `.env` not edited):

| Key | Role |
| --- | --- |
| `SHIPPING_PROVIDER` | Default `sandbox` |
| `PATHAO_CLIENT_ID` / `PATHAO_CLIENT_SECRET` | Pathao OAuth-style stubs |
| `PATHAO_ENABLED` / `PATHAO_SANDBOX` | Config flags |
| `STEADFAST_API_KEY` / `STEADFAST_SECRET_KEY` | Steadfast stubs |
| `STEADFAST_ENABLED` / `STEADFAST_SANDBOX` | Config flags |
| `COD_ENABLED` / COD max / divisions | COD eligibility (not courier API) |

**External deps (when SHIP goes live):** official Pathao and/or Steadfast API docs, sandbox credentials, webhook signing secrets (if offered), HTTPS callback URL, ops runbook for failed consignments. No live dependency is required while `SHIPPING_PROVIDER=sandbox`.

---

## 4. Recommended SHIP-1 scope (minimal, no duplicate modules)

1. **Keep** `ShippingQuoteService` + `commerce.shipping_methods` as checkout fee source — do not add a parallel quote module.
2. **Implement one** live `ShippingProvider` under `App\Services\Shipping\Providers\` and wire it in `ShippingProviderManager` (mirror payment’s unavailable-live pattern; never invent consignments).
3. **Reuse** `ShippingIntegrationService::registerWithProvider` / `syncTracking` and existing Order-detail admin buttons — no new shipment CRUD app in SHIP-1.
4. **Defer** shipping webhooks until the chosen courier’s callback contract is documented; staff sync-tracking remains the pull path.
5. **Leave** COD remittance in `CodService` / finance — do not fold into a new shipping module.
6. **Defer** zone tables and Shipping Settings admin unless product requires editable rates in SHIP-1.
7. **Gate:** stay on `SHIPPING_PROVIDER=sandbox` until adapter + credentials + non-fictional tracking evidence exist; preserve sandbox/fictional labels.

**Out of SHIP-1:** live payment gateways, marketplace multi-courier marketplaces, redesign of checkout, inventory rebuild.

---

## 5. Blockers

| Blocker | Notes |
| --- | --- |
| No live provider classes | Env stubs cannot book or track for real |
| No shipping webhooks | Push updates unavailable |
| No official courier integration proof | COM-2B item 20 NOT TESTED |
| Launch also blocked by live payments | COM-2B item 19 / launch NOT READY |
| Admin settings / shipment queue absent | Ops scale limitation; not required for first adapter if Order detail reused |

---

## 6. Public launch

**NOT READY** — live courier and live payments remain open. SHIP-0 is audit only; do not start SHIP-1 implementation from this document without an explicit next checkpoint.

## STOP

SHIP-0 complete. Single deliverable: this file.
