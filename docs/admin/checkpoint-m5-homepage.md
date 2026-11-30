# Checkpoint M5 — Homepage Integration

## Seeded & Verified

- `CmsHomepageSeeder` seeds `home` (`locale: en`, `template: home`) with **16 sections** (`s01_concierge` through `s15_final_cta`) in **draft** state.
- `HomepageManagerPage.tsx` now reads staff pages (`listPages`) so draft homepages are immediately visible and open directly into `/content/cms/visual/:id`.

## Storefront Rendering (`/` + `CmsPageBridge`)

- When `home` is **draft**: `/` preserves Stitch `DesignFallbackHome` (`HomePageView`).
- When `home` is **published** (via `Submit → Approve → Publish`): `/` renders `<main data-cms-source="cms">` via `PageRenderer` with live catalog categories/products/brands, active deals, AI picks, newsletter form, and published global announcement bar.
- Hidden sections (`is_enabled = false`) and device-restricted sections are excluded from both public `published_snapshot` and `PageRenderer`.

## Live Browser Verification

Confirmed in browser E2E: editing/adding/moving/hiding/duplicating/deleting sections on `home`, previewing draft via token, publishing to `/`, and restoring revisions.
