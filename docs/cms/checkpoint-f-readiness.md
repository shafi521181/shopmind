# Checkpoint F Readiness

> **Status:** Checkpoint F implemented 2026-11-17. See `checkpoint-f-architecture.md` and `checkpoint-f-test-results.md`.

Checkpoint E delivered the Admin visual builder, publishable-section gate, and documentation. **Do not start Checkpoint F without explicit approval.**

## Ready inputs for F

1. Stable builder route and three-panel UX wired to C APIs
2. 15 publishable storefront renderers with matching allowlist
3. Clear deferred list (16 types) prioritized for homepage/brands commerce sections
4. Preview token + approval workflow unchanged and regression-tested

## Suggested Checkpoint F scope (proposal only)

1. Implement storefront renderers for homepage commerce: `category_grid`, `product_rail`, `brand_grid`, `promo`/`flash_deals` as needed
2. Wire dynamic data sources to authoritative commerce APIs (no CMS price/inventory copies)
3. Deepen live iframe/canvas sharing of storefront components if approved
4. Global section dependency browser
5. Richer rich_text WYSIWYG without breaking Stitch tokens
6. Expand automated E2E for builder DnD + publish

## Out of scope until approved

- Marketplace / multi-vendor
- Replacing classic PLP/PDP with CMS
- Editing `/Design` Stitch sources
- `migrate:fresh`
