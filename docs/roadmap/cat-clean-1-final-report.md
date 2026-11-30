# CAT-CLEAN-1 — Catalog & Storefront Integration Cleanup

**Date:** 2026-11-23  
**Depends on:** SF-HARDEN-1  
**Constraints:** No backend/.env · No MySQL · No payments · No Design folder edits · No deploy/commit  

---

## 1. Verdict

| Field | Value |
| --- | --- |
| Status | **PASS** (catalog/CTA dual-path cleanup) |
| Public launch | **NOT READY** |

One session authority for bag mutations when live: `LiveCartProvider` + `useBagActions`. Fixture `CommerceProvider` cart writes are refused in live/production. Deals commerce data is live-API-only; chrome is non-transactional.

---

## 2. Dual-mount findings and fixes

| Finding | Fix |
| --- | --- |
| Root layout mounts **one** `CommerceProvider` wrapping **one** `LiveCartProvider` (not duplicate instances) | Confirmed single tree |
| Dual **paths**: fixture `addToCart` still used by home/AI/wishlist/compare while live cart owned shell counts | Introduced `useBagActions` — live → `liveCart.addItem`; fixture mode → CommerceProvider |
| `CommerceProvider.addToCart` / `buyNowHref` could still mutate localStorage under live | Refuse mutations when `!checkoutFixturesEnabled()` |
| Listing cards used `canAddToCart` (fixture catalog lookup) → live products forced to “View Options” | `canQuickAdd` accepts numeric API variant ids; `defaultVariantId` on `ProductCardModel` |
| Home grids resolved variants via `fixtureProducts` only | Removed fixture product lookup; use card `defaultVariantId` |

**Authority model**

- **Live / production:** bag counts + mutations = `LiveCartProvider` (Laravel `/cart`). Compare/saved-for-later remain on CommerceProvider (non-checkout).
- **Fixture / explicit local checkout fixtures:** CommerceProvider localStorage cart + design cart/checkout views.
- Guest/auth cart merge: unchanged backend `/cart/merge` + recovery merge UX (`CartRecoveryView`).

---

## 3. Deals / fixture cleanup

| Surface | Status |
| --- | --- |
| Product rows, prices, % off, offer counts | Live `searchProducts(..., { allowFixtures: false })` + live facets |
| Client pagination/filters on Deals | `useProductListing(..., { allowFixtures: false })` |
| Brands/categories on Deals SSR | `allowFixtures: false` |
| API failure | `CatalogUnavailable` (no fixture substitute) |
| Design chrome | New `deals-design-chrome.ts` — labels/hero media/titles only; no ৳ prices, flash stock, voucher codes, or fake metrics |

---

## 4. Facet integration status

| Item | Status |
| --- | --- |
| `mapFacets` ↔ `/catalog/facets` | Verified: category/brand/availability/price/attr.* keys + minor→major price |
| Deals filters | Category/price selects + facet-driven category offer counts from live listing |
| Shop/listing hybrid pagination | Same mapper; facets from SSR initial response |
| Browser facet matrix on published catalog | **NOT RUN** (no safe live browser session this checkpoint) |

---

## 5. Non-commerce fixture surfaces (classified)

| Surface | Class | Notes |
| --- | --- | --- |
| Deals chrome labels/hero | **Safe** | Non-transactional; commerce isolated |
| Journal / policies / support FAQ | **Safe (interim)** | Content placeholders; CMS preferred later |
| Campaigns / flash Design fixtures | **Removable / CMS** | Not rendered on live Deals path; keep file for Design parity only |
| AI assistant / AI search adapters | **Requires live AI** | Outside CAT-CLEAN; CTAs now use live bag when fixtures off |
| Wishlist guest fixture enrich | **Partial** | Live wishlist API when signed-in; guest may still enrich from fixture catalog until product hydrate API |

---

## 6. Files changed

- `storefront/src/hooks/useBagActions.ts` (+ test)
- `storefront/src/providers/CommerceProvider.tsx`
- `storefront/src/types/commerce.ts`, `lib/product-mapper.ts`
- `features/catalog/components/ProductGrid.tsx`
- `features/catalog/hooks/useProductListing.ts`
- `features/home/HomeProductGrid.tsx`, `HomeNewArrivals.tsx`, `HomeAiDiscovery.tsx`
- `features/pdp/RelatedProducts.tsx`, `wishlist/WishlistView.tsx`
- `features/compare/CompareTable.tsx`
- `features/ai/AiSearchView.tsx`, `ChatRecommendationList.tsx`
- `features/deals/DealsDesignView.tsx`, `app/(storefront)/deals/page.tsx`
- `data/fixtures/deals-design-chrome.ts`
- Tests: `deals-chrome`, `commerce-authority`, `cat-clean-facets`, `useBagActions`
- Report: `docs/roadmap/cat-clean-1-final-report.md`

---

## 7. Tests

```text
npm test -- --run src/hooks/useBagActions.test.ts \
  src/features/deals/deals-chrome.test.ts \
  src/providers/commerce-authority.test.ts \
  src/lib/mappers/cat-clean-facets.test.ts \
  src/lib/mappers/catalog.test.ts \
  src/lib/integration-mode.test.ts \
  src/services/sf-harden-cart-guard.test.ts
```

| Result | Exit |
| --- | --- |
| 7 files · 24 tests passed | **0** |

---

## 8. Browser QA

**NOT RUN** — no authenticated live storefront session exercised in this checkpoint. Remaining manual: `/shop` filter chips, `/deals` filters, grid Add to bag → drawer counts, PDP Buy Now → `/checkout`.

---

## 9. Remaining blockers (launch)

1. Live payment sandbox (**PAY-LIVE-1**) still BLOCKED / UNVERIFIED  
2. Courier / AI live providers UNVERIFIED  
3. Browser facet + CTA acceptance on published catalog  
4. Optional: guest wishlist hydrate without fixture catalog  
5. Campaign/CMS for remaining marketing chrome  

---

## 10. Acceptance

| Criterion | Result |
| --- | --- |
| One authoritative commerce bag state (live) | PASS |
| Live cart CTAs consistent | PASS |
| Deals no fixture commerce in production/live path | PASS |
| Facets backend-authoritative (mapper + Deals) | PASS (browser NOT RUN) |
| No production fixture fallback (SF-HARDEN retained) | PASS |
| UI redesign avoided | PASS |
| Checkout/payment/inventory contracts unchanged | PASS |

**CAT-CLEAN-1: PASS**  
**Public launch: NOT READY**
