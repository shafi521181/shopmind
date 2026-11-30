# SHIP-1A.2 — Pathao Courier Adapter

**Date:** 2026-11-22  
**Verdict:** **PASS** (adapter + mocked tests). Live merchant booking **not** exercised.  
**Public launch:** **NOT READY**

---

## Summary

Pathao Courier is implemented as a live-capable provider behind the existing `ShippingProvider` contract. Default remains `sandbox`. Steadfast stays unavailable (SHIP-1A.1 Steadfast adapter / `docs/shipping/ship-1a1-final-report.md` were **not present** in the tree). No real Pathao HTTP calls were made; no webhooks; no admin pages; COD finance unchanged; `backend/.env` not edited.

---

## API contract evidence

Primary public Pathao Merchant (Aladdin) documentation used (not invented):

| Source | Role |
| --- | --- |
| [Pathao Courier Merchant API Integration Documentation](https://hackmd.io/@saikat/HyX7Wa2eR) | Endpoints, sandbox/production hosts, token grants, create order fields, order info, stores, city/zone lists |
| Cross-check: Pathao org WooCommerce plugin / community SDKs citing the same `/aladdin/api/v1/*` paths | Confirms consignment create + info shapes |

| Documented endpoint | Used for |
| --- | --- |
| `POST {base}/aladdin/api/v1/issue-token` | Password + refresh_token grants |
| `GET {base}/aladdin/api/v1/stores` | Store selection fallback |
| `POST {base}/aladdin/api/v1/orders` | Courier order creation |
| `GET {base}/aladdin/api/v1/orders/{consignment_id}/info` | Status sync |
| `GET {base}/aladdin/api/v1/countries/1/city-list` | City resolve (optional if defaults set) |
| `GET {base}/aladdin/api/v1/cities/{city_id}/zone-list` | Zone resolve (optional if defaults set) |

Hosts from docs: sandbox `https://courier-api-sandbox.pathao.com`, production `https://api-hermes.pathao.com`.

**Merchant capability required:** Pathao Courier merchant account with API `client_id` / `client_secret`, panel email/password, and at least one store. City/zone IDs must be known (config defaults or address name match).

**Not implemented (deferred by SHIP-0 / this checkpoint):** inbound Pathao webhooks, Pathao `merchant/price-plan` for checkout fees, bulk orders.

---

## Files changed

| File | Change |
| --- | --- |
| `backend/app/Services/Shipping/Providers/Pathao/PathaoClient.php` | **Added** — token lifecycle, HTTP errors, documented GETs/POSTs |
| `backend/app/Services/Shipping/Providers/Pathao/PathaoShippingProvider.php` | **Added** — create + fetchTracking + status map + duplicate guard |
| `backend/app/Services/Shipping/ShippingProviderManager.php` | Wire `pathao` when enabled+credentials; steadfast still 503 |
| `backend/app/Services/Shipping/ShippingIntegrationService.php` | Reject re-register when `provider_shipment_id` set |
| `backend/config/shopmind.php` | Pathao credential/config keys |
| `backend/.env.example` | Document Pathao keys (no secrets) |
| `backend/tests/Unit/Shipping/PathaoShippingProviderTest.php` | **Added** — mocked HTTP + manager selection |

---

## Behaviour notes

- **Auth:** access token cached; refresh_token attempted; 401 clears cache and retries once.
- **Timeouts / 429 / 422 / malformed JSON:** mapped to `DomainException` codes (`pathao_timeout`, `pathao_rate_limited`, `pathao_validation_failed`, `*_malformed`).
- **Statuses:** Pathao `order_status` / `order_status_slug` → internal codes (`pending`, `picked_up`, `in_transit`, `out_for_delivery`, `delivered`, `returned`, `failed`, …).
- **Duplicate booking:** local guard on existing `provider_shipment_id`; Pathao `merchant_order_id` = order number for provider-side uniqueness when Pathao rejects duplicates.
- **Rates:** still `ShippingQuoteService` config methods (SHIP-0); Pathao price-plan not used for checkout.
- **Sandbox flag:** `PATHAO_SANDBOX=true` → sandbox host; `isSandbox()` true so staff UI can warn.

---

## Credentials setup (no secrets stored)

Set in server env (never commit):

```
SHIPPING_PROVIDER=sandbox   # keep until live verification
PATHAO_ENABLED=true
PATHAO_SANDBOX=true
PATHAO_CLIENT_ID=
PATHAO_CLIENT_SECRET=
PATHAO_USERNAME=            # merchant email
PATHAO_PASSWORD=
PATHAO_STORE_ID=
PATHAO_DEFAULT_CITY_ID=     # recommended
PATHAO_DEFAULT_ZONE_ID=     # recommended
PATHAO_SENDER_NAME=
PATHAO_SENDER_PHONE=        # 11-digit BD mobile
```

Only after a successful **non-production** register+sync against Pathao sandbox with a disposable order should `SHIPPING_PROVIDER=pathao` be considered for staging.

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `php artisan test --filter=PathaoShippingProviderTest` | **7 passed** (17 assertions) | **0** |
| `php artisan test --filter=test_sandbox_shipping_tracking_is_labeled_fictional` | **1 passed** (9 assertions) | **0** |

No real courier bookings. Full regression suite not required for this checkpoint.

---

## Remaining blockers

| Item | Notes |
| --- | --- |
| Live Pathao sandbox/production proof | Not run (constraint) |
| Steadfast adapter / SHIP-1A.1 report | Missing in repo |
| Webhooks | Explicitly out of scope |
| Checkout Pathao price-plan | Out of scope; config fees remain |
| City/zone quality | Name match can fail without default IDs |
| Public launch | Still blocked by live payments + unverified live courier ops |

---

## STOP

SHIP-1A.2 complete. No deploy. No commit.
