# HOME-FLASH-CAROUSEL-1 — Final Report

**Status:** PARTIAL  
**Public launch:** NOT READY  
**Date:** 2026-11-26

## Root cause of design mismatch

Homepage vault section (`HomeDeals`) was mapped to **campaign tiles** (`HomepageCampaign`: title/description/Browse deal), not catalog **product cards**.

In `homepage.ts` `loadCatalogSlices`, live `onSale` products were stripped to image+copy tiles, discarding:

- selling / compare-at prices
- discount %
- wishlist / ATC affordances
- ratings (when present)
- default variant IDs

A customer-facing disclaimer (“Campaign cards only — no invented countdowns…”) replaced the design countdown + commerce UI. Layout used a wrapping multi-row grid instead of a single-row carousel.

Demo/placeholder look came primarily from **wrong data shape + product-thumb media**, not a missing Design asset.

## Original vs restored

| Element | Before | After |
|---|---|---|
| Header | Disclaimer copy | Design eyebrow + serif title |
| Countdown | Absent / blocked by disclaimer | Real `ends_at` when timed flash campaign live; hidden otherwise |
| CTA | Light “View all vault drops” | Dark inverse “View All Vault Drops” → `/deals` |
| Cards | Campaign browse tiles | White 4:5 product cards |
| Badge | Optional campaign label | Authoritative `% OFF` from compare-at |
| Wishlist / ATC | Missing | Live Wishlist + Bag actions |
| Layout | Multi-row grid | Single-row snap carousel + arrows |

## Carousel implementation

- CSS scroll-snap horizontal rail (no new library)
- Responsive card widths (~1.2 / 2 / 3 / 4 visible)
- Prev/Next arrows (disabled at ends; hidden when unnecessary via scroll metrics)
- Autoplay **OFF** by default; CMS `autoplay` optional with pause on hover
- Reduced-motion respected

## Backend / APIs

**Reused (no shared DB mutation):**

- `GET /api/v1/promotions/campaigns/active?flash_only=1`
- Catalog search `onSale=true` for compare-at products
- Existing LiveCart / Wishlist providers
- Existing Admin campaign CRUD (`PromotionController`)

**Updated:**

- CMS `flash_deals` section schema v2 in `SectionRegistry.php` (copy/layout flags; prices still authoritative from catalog/promotions)

**Migrations:** none (constraint: do not mutate shared MySQL).

## Admin / CMS

- Admin campaign module: **reused**, not duplicated
- Visual Builder schema: flash_deals defaults aligned to vault design
- Staging Admin browser E2E: **BLOCKED** (no mutating shared DB; staging isolation not verified this pass)

## Dynamic pricing & countdown evidence

- Homepage HTML (`/?…`): `data-home-vault="flash-carousel"`, `Add to Bag`, `% OFF`, disclaimer removed, “Browse deal” gone
- Countdown label absent when no live timed flash campaign (correct fail-closed; not fabricated)

## Files created / modified

**Created**

- `storefront/src/features/home/components/VaultCountdown.tsx`
- `docs/roadmap/home-flash-carousel-1-final-report.md`

**Modified**

- `storefront/src/features/home/components/HomeDeals.tsx`
- `storefront/src/features/home/components/HomePageView.tsx`
- `storefront/src/types/homepage.ts`
- `storefront/src/services/homepage.ts`
- `storefront/src/services/homepage-cms-map.ts`
- `storefront/src/services/homepage.test.ts`
- `storefront/src/services/homepage-cms-map.test.ts`
- `storefront/src/data/fixtures/homepage.ts`
- `backend/app/Services/Cms/SectionRegistry.php`

## Tests

```
npx vitest run src/services/homepage.test.ts src/services/homepage-cms-map.test.ts
→ 2 files, 10 tests, exit 0
```

## Remaining blockers

1. No active timed `is_flash_sale` campaign with `ends_at` in shared DB → countdown not shown until Admin publishes one (by design).
2. Campaign-scoped product eligibility vs generic `onSale` catalog list — full promotion-product join not extended without schema/seed work (blocked by shared DB rule).
3. Approved review aggregates often absent on listing cards → rating row hidden when unknown.
4. Staging mutating commerce/Admin browser E2E: BLOCKED.
5. Pixel QA across 1440/1280/1024/768/390: partial (markup verified; screenshot matrix not fully archived).

## Verdict

**PARTIAL** — storefront design + product carousel + live prices/ATC/wishlist restored without fabricating commercial facts. Timed countdown and campaign-scoped SKUs require a live flash campaign in Admin / isolated staging.
