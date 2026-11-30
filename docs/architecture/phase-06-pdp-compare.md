# Phase 06 — Product Details & Comparison

**Date:** 2026-11-16  
**Stitch sources:** `04Product Details-2.html` (canonical PDP B), `04. Product Details.html` (A — rejected for ATC/qty), `10.Product Comparison.html`

## Canonical decisions

- PDP B: gallery, qty, clearer purchase, homepage-aligned IA
- Specs / reviews / FAQs via tabs + progressive disclosure (accordion)
- Single related-products strip (no duplicate carousels)
- AI concierge is an entry point — not a verified verdict
- Compare AI notes only after explicit `requestAiCompareSummary`
- Missing specs render as `—` / null — never invented
- Compare limit: `COMPARE_LIMIT` (`src/config/commerce.ts`)

## Routes

| Route | Behavior |
|-------|----------|
| `/products/[slug]` | Dynamic PDP |
| `/compare?ids=` | Side-by-side comparison |

## Shared state

`CommerceProvider` — localStorage cart + compare tray; syncs shell bag counts.

## Manual QA

1. `/products/commute-headphones` — switch variant; price/SKU/availability update  
2. OOS variant disabled; Add to Bag shows error  
3. Mobile sticky purchase remains visible  
4. Listing Compare → tray → Open comparison  
5. Diffs-only toggle; missing attrs show `—`  
6. Generate AI notes only after button click  

## Verification (2026-11-16)

- `npm run typecheck` — pass  
- `npm run test` — 23 tests pass  
- `npm run lint` — pass (after unused import cleanup)  
- `npm run build` — pass (`/products/[slug]`, `/compare`)
