# B2B-SF-1 — B2B Pricing & Storefront Integration

**Date:** 2026-11-23  
**Mode:** Integrate existing `CorporatePricingService` into storefront cart/checkout/PDP (no `.env`, no shared MySQL, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS**

Eligible B2B buyers (active company + `company_contacts.user_id`) receive server-resolved contract/price-list unit prices on PDP (`b2b_pricing`), cart lines, and checkout order totals. Guests and unlinked retail users keep catalog prices. Quantity tiers recalculate server-side; client amounts are never trusted.

---

## Audit → gap closed

| Area | Before | After |
| --- | --- | --- |
| Staff B2B price lists/contracts | Present | Reused (no second engine) |
| Storefront cart/checkout unit price | Catalog variant price | `CorporatePricingService::resolveForUser` |
| PDP eligible price | Missing | `b2b_pricing` on variants when eligible |
| Eligibility | Implicit / staff-only | `CompanyService::eligibleCompanyForUser` |
| Admin contact → shopper link | Partial | `user_id` on Companies contact form |

---

## Reused

- `CorporatePricingService` (lists, contracts, min_quantity tiers)
- `CartPricingService` / `CartService` / `CheckoutService` (coupons, promotions, tax, shipping, loyalty, inventory)
- Admin B2B companies/price-list APIs

## Implemented

- Eligibility + `resolveForUser` catalog fallback
- Cart add/update + recalculate overwrite stale unit prices
- Checkout `company_id` / `channel: b2b` from pricing context
- `GET /me/b2b/status`, `POST /me/b2b/pricing/quote`
- Public product show attaches `b2b_pricing` only for eligible shoppers
- Storefront mapper + PDP corporate display + qty quote refresh
- Admin contact `user_id` field

---

## Files

**Backend:** `CompanyService.php`, `CorporatePricingService.php`, `CartPricingService.php`, `CartService.php`, `CheckoutService.php`, `StorefrontB2bController.php`, `PublicProductController.php`, `ProductVariantResource.php`, `routes/api.php`, `B2bSf1StorefrontPricingTest.php`

**Storefront:** `types/contracts.ts`, `types/catalog.ts`, `lib/mappers/catalog.ts` (+ test), `services/live/b2b-api.ts` (+ test), `services/live/catalog-api.ts`, `features/pdp/components/PurchasePanel.tsx`

**Admin:** `features/b2b/CompaniesPage.tsx`

**Docs:** `docs/roadmap/b2b-sf-1-final-report.md`

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `B2bSf1StorefrontPricingTest` (3) | **26 assertions passed** | **0** |
| `catalog.test.ts` + `b2b-api.test.ts` (11) | **passed** | **0** |

Browser E2E: **SKIPPED** (no isolated browser fixtures required for this pass)

---

## Pricing / checkout verification

- Buyer qty 1 → 800 minor; qty 10 → 700 minor (tier)
- Retail / suspended company → catalog 1000 minor; no `b2b_pricing`
- Cart subtotal after tier: 10 × 700 = 7000 minor
- Checkout continues to use recalculated lines + existing coupon/loyalty/tax/shipping paths

---

## Remaining gaps

- Corporate RFQ form may still fall back when CMS form API is unavailable (`corporate.ts`)
- PDP qty-1 B2B hint requires authenticated product fetch; tiers refresh via quote API
- No dedicated admin vitest for contact `user_id` UI
- Live browser journey not run this checkpoint

---

## Status

**PASS** · **Public launch: NOT READY**

## STOP

B2B-SF-1 complete.
