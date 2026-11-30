# SHIP-1A.1 — Steadfast Courier Adapter

**Date:** 2026-11-22  
**Verdict:** **PASS** (adapter + mocked tests). Live merchant booking **not** exercised.  
**Public launch:** **NOT READY**

---

## Summary

SteadFast Courier is implemented as a second live-capable provider behind the existing `ShippingProvider` contract. Default remains `sandbox`. Pathao (SHIP-1A.2) is unchanged in behavior. No real Steadfast HTTP calls; no webhooks; no admin pages; checkout quotes and COD finance untouched; `backend/.env` not edited.

---

## API documentation evidence

| Source | Role |
| --- | --- |
| [SteadFast API Documentation (Postman)](https://documenter.getpostman.com/view/26211192/2sAYJ1mhpk) | Official merchant API: `create_order`, headers `api-key` / `secret-key`, consignment response shape |
| [steadfast-it/SteadFast-Laravel-Package](https://github.com/steadfast-it/SteadFast-Laravel-Package) | Same base `https://portal.packzy.com/api/v1`; status endpoints and delivery status values |

| Documented endpoint | Used for |
| --- | --- |
| `POST {base}/create_order` | Consignment creation |
| `GET {base}/status_by_cid/{id}` | Status sync by consignment id |
| `GET {base}/status_by_invoice/{invoice}` | Fallback status sync |
| `GET {base}/status_by_trackingcode/{code}` | Fallback status sync |

Base URL from docs: `https://portal.packzy.com/api/v1`. No separate public sandbox host is documented; `STEADFAST_SANDBOX` marks non-production credential use only.

**Required merchant capability:** SteadFast / Packzy API key + secret key. Invoice uniqueness (`order_number`) is the documented duplicate-booking lever.

**Not implemented:** bulk create, pickup request, return request, webhooks, checkout rate shopping.

---

## Files changed

| File | Change |
| --- | --- |
| `backend/app/Services/Shipping/Providers/Steadfast/SteadfastClient.php` | **Added** |
| `backend/app/Services/Shipping/Providers/Steadfast/SteadfastShippingProvider.php` | **Added** |
| `backend/app/Services/Shipping/ShippingProviderManager.php` | Register steadfast when enabled+keys; Pathao path preserved |
| `backend/config/shopmind.php` | Steadfast `base_url`, timeout, enabled keys |
| `backend/.env.example` | `STEADFAST_ENABLED`, `STEADFAST_SANDBOX` (no secrets) |
| `backend/tests/Unit/Shipping/SteadfastShippingProviderTest.php` | **Added** |

Pathao provider/client files were not modified.

---

## Credentials setup (examples only)

```
SHIPPING_PROVIDER=sandbox
STEADFAST_ENABLED=true
STEADFAST_SANDBOX=true
STEADFAST_API_KEY=
STEADFAST_SECRET_KEY=
# optional: STEADFAST_BASE_URL=https://portal.packzy.com/api/v1
```

Keep `SHIPPING_PROVIDER=sandbox` until a disposable non-production register+sync is proven.

---

## Tests (targeted)

| Suite | Result | Exit |
| --- | --- | --- |
| `SteadfastShippingProviderTest` | **7 passed** | **0** |
| `PathaoShippingProviderTest` | **7 passed** | **0** |
| `test_sandbox_shipping_tracking_is_labeled_fictional` | **1 passed** | **0** |
| Combined filter run | **15 passed** (43 assertions) | **0** |

---

## Remaining blockers

| Item | Notes |
| --- | --- |
| Live Steadfast proof | Not run (constraint) |
| Live Pathao proof | Still outstanding from SHIP-1A.2 |
| Webhooks / admin shipment UI | Out of scope |
| Public launch | Still blocked by live payments + unverified live courier ops |

---

## STOP

SHIP-1A.1 complete. No deploy. No commit.
