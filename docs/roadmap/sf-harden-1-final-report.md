# SF-HARDEN-1 — Storefront Fixture & Live API Hardening

**Date:** 2026-11-23  
**Scope:** Features #2 Catalog, #3 Filters, #5 Checkout, #15 Coupons (storefront dual-path only)  
**Constraints:** No backend/.env changes · No MySQL mutations · No payments · No Design edits · No deploy/commit  

---

## 1. Verdict

| Field | Value |
| --- | --- |
| Status | **PASS** (storefront commerce fixture isolation) |
| Public launch | **NOT READY** (live pay/ship/AI/infra still open per ROADMAP-2) |

Production builds force `integrationMode() === "live"`, disable checkout fixtures, and fail closed on API errors. Local/test fixtures remain available when explicitly configured.

---

## 2. Fixture paths found and corrected

| Area | Prior risk | Correction |
| --- | --- | --- |
| `integrationMode` / hybrid | Production could honor `hybrid` + silent `withLiveFallback` | Production always `live`; fallback never runs in production/live |
| `shouldUseFixtures` | `NEXT_PUBLIC_USE_*_FIXTURES=true` could leak in prod | Production always `false` (tests may pass `explicit: true`) |
| `checkoutFixturesEnabled` | Hybrid + unset flags → fixture place-order | Production forced off; live `placeOrder` only |
| `placeOrder` | Hybrid fallthrough to fixture orders/prices | Live start/submit only when fixtures off; errors return `ok: false` |
| Catalog `listCategories` / `listBrands` / search / PDP | `withLiveFallback` could substitute fixtures | Live-only when `preferFixtures` false; fixtures only when allowed |
| Cart drawer / `buildCartSnapshot` / `validateCouponCode` | Fixture pricing/coupons callable in prod UI path | Snapshot skipped when live; adapters throw if fixtures disabled |
| Deals page | Listing already live + `CatalogUnavailable` | Unchanged; design chrome still uses `deals-design` copy (non-commerce) |

---

## 3. Development vs production behavior

| Mode | When | Commerce data |
| --- | --- | --- |
| **Production** (`NODE_ENV=production`) | Deployed storefront | Live Laravel APIs only. API failure → throw / safe empty/error UI. No fixture products, prices, stock, coupons, or orders. |
| **Live** (`NEXT_PUBLIC_INTEGRATION_MODE=live`) | Local pointing at API | Same fail-closed live path. |
| **Hybrid** (default non-prod) | Local without forcing live | Fixtures when `NEXT_PUBLIC_USE_*_FIXTURES` is true/unset; live-only when flag is `false`/`0`. No silent fallback once fixtures are off. |
| **Fixture** | Explicit local/tests | Adapters only (`allowFixtures: true` / checkout fixtures on). |
| **Vitest** | Unit tests | May pass `allowFixtures: true` or leave non-prod defaults for deterministic adapters. |

Cart/checkout pages: `checkoutFixturesEnabled()` → `CartDesignView` / `CheckoutDesignView`; otherwise `LiveCartView` / `LiveCheckoutView` (server-authoritative totals, coupons, inventory).

---

## 4. Files changed

| File | Change |
| --- | --- |
| `storefront/src/lib/integration-mode.ts` | Production→live; fail-closed `withLiveFallback`; `checkoutFixturesEnabled` |
| `storefront/src/config/env.ts` | Production default `integrationMode: live` (prior) |
| `storefront/src/services/checkout.ts` | `placeOrder` live-only when fixtures off (prior) |
| `storefront/src/services/catalog.ts` | Categories/brands/live-first; no fixture fill when fixtures off |
| `storefront/src/services/cart.ts` | Guards on fixture coupon/snapshot |
| `storefront/src/features/cart/components/CartDrawer.tsx` | No fixture snapshot when live cart active |
| `storefront/src/lib/integration-mode.test.ts` | New |
| `storefront/src/services/sf-harden-*.test.ts` | New focused isolation tests |

---

## 5. Tests (focused)

```text
npm test -- --run src/lib/integration-mode.test.ts \
  src/services/sf-harden-catalog.test.ts \
  src/services/sf-harden-checkout.test.ts \
  src/services/sf-harden-cart-guard.test.ts \
  src/services/catalog-live.test.ts \
  src/services/cart.test.ts
```

| Result | Exit |
| --- | --- |
| 6 files · 17 tests passed | **0** |

Coverage: production fixture lockout, fail-closed fallback, catalog API failure, explicit local fixtures, placeOrder fail-closed, cart/coupon production guards, existing cart fixture adapter tests.

---

## 6. Production safety status

| Check | Status |
| --- | --- |
| Production never silently uses fixture commerce data | **Met** (mode + guards + live placeOrder/cart/coupon paths) |
| API failures → safe user-facing states | **Met** for catalog listing (`CatalogUnavailable`) and checkout (`ok: false`); live cart surfaces API errors |
| Checkout cannot trust fixture pricing/inventory | **Met** when fixtures off (server cart/checkout); fixture adapters throw in production |
| Local/test fixtures preserved | **Met** |
| Shared catalog / financial records unchanged | **Met** (storefront-only) |

---

## 7. Remaining CAT-CLEAN-1 gaps (separate)

Track under **CAT-CLEAN-1** (not closed by SF-HARDEN-1):

1. **Design-chrome fixtures** — `DealsDesignView` / similar still import Stitch copy/hero assets (`deals-design`); product rows are live, but chrome is not CMS-driven.
2. **CommerceProvider dual-mount** — fixture localStorage cart still mounted beside `LiveCartProvider` for compare/saved; some listing CTAs may still call fixture `addToCart` unless routed through live helpers.
3. **Non-commerce fixture surfaces** — journal/policies/campaigns/support/AI adapters remain fixture-first (outside #2/#3/#5/#15 commerce hardening).
4. **Browser facet matrix** — live facet/filter QA still recommended on published catalog.
5. **Published eligibility polish** — storefront relies on API eligibility; residual client fillers should stay gated (already fail-closed when fixtures off).

---

## 8. Acceptance checklist

| Criterion | Result |
| --- | --- |
| Production never silently uses fixture commerce data | PASS |
| API failures produce safe user-facing states | PASS |
| Checkout cannot trust fixture pricing/inventory | PASS |
| Local development and test fixtures remain | PASS |
| No shared catalog/financial record changes | PASS |

**SF-HARDEN-1: PASS**  
**Public launch: NOT READY**
