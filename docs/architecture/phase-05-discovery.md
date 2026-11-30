# Phase 05 — Product Discovery

**Date:** 2026-11-16  
**Stitch sources:** `Catalogy.html`, `Category  Details Page.html`, `Brand.html`, `flagship_brand_storefront_catalog.html`

## Canonical UX decisions

- Shared `ProductListingLayout` — compact title + filters, **no repeating editorial heroes** on PLPs
- URL is source of truth for `q`, `brand`, `availability`, `minPrice`, `maxPrice`, `attr.*`, `sort`, `page`
- Category attribute filters come from `Category.attributeSchema` (not hardcoded page components)
- AI prompt chips are optional and never replace standard filters
- Fixture banner when `source: fixture`

## Routes

| Route | Behavior |
|-------|----------|
| `/shop` | Full catalog listing |
| `/categories` | Category index |
| `/categories/[slug]` | Category listing + schema facets |
| `/brands` | Brand index |
| `/brands/[slug]` | Brand listing |

## Contracts

`Product`, `ProductVariant`, `Category`, `Brand`, `ProductAttribute`, `FilterFacet`, `ListingQuery`, `PaginatedProductResponse` in `src/types/catalog.ts`.

## Adapter

`src/services/catalog.ts` — fixture engine now; swap to Laravel `/api/v1/products` later with same query shape.

## Verification (2026-11-16)

- `npm run typecheck` — pass  
- `npm run test` — 20 tests pass (incl. listing-query + catalog)  
- `npm run lint` — pass  
- `npm run build` — pass (`/shop`, `/categories/[slug]`, `/brands/[slug]` dynamic)

## Manual QA

1. `/shop` — change sort, confirm URL updates and results reorder  
2. Apply brand + price; paginate; confirm filters persist  
3. `/categories/audio-tech` — ANC / connectivity facets appear  
4. Mobile: Filters drawer opens; chips remove filters  
5. AI chips navigate without clearing the ability to use sidebar filters  

## Explicit non-goals (Phase 05)

- Live Laravel catalog API  
- Full PDP experience (Phase 06)  
- Cart / wishlist persistence  
