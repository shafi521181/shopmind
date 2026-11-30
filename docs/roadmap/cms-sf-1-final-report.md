# CMS-SF-1 — Homepage CMS & Storefront Integration

**Date:** 2026-11-22  
**Mode:** Implementation (no `.env` edits, no shared MySQL mutations, no deploy/commit)  
**Public launch:** **NOT READY**

---

## Verdict: **PASS** (PARTIAL on browser E2E)

Published CMS homepage content maps into the existing premium `HomePageView` (no redesign). Draft/unpublished content never appears publicly. Catalog product rails stay live-API-backed. Design fixture marketing copy no longer bleeds when fixtures are off.

---

## What changed

| Area | Change |
| --- | --- |
| Storefront homepage | `/` loads `getHomepagePayload({ allowFixtures: false })` → `HomePageView` |
| CMS mapping | `homepage-cms-map.ts` maps published sections → hero, teaser, promos, trust, testimonials, newsletter, CTAs |
| Fixture bleed | `emptyApiHomepage` is a neutral shell (no Design fixture hero/testimonials/banners) |
| Visibility | Disabled CMS sections filtered; empty HomePageView slices omitted |
| Safety | `safeCmsHref` / `asCta` block `javascript:` / unsafe URLs; promo banners sanitized |
| Journal | Already CMS-only index + published article body (unchanged) |

### Files

- `storefront/src/services/homepage.ts`
- `storefront/src/services/homepage-cms-map.ts` (+ test)
- `storefront/src/services/homepage.test.ts`
- `storefront/src/app/(storefront)/page.tsx`
- `storefront/src/features/home/components/HomePageView.tsx`
- `storefront/src/cms/section-utils.ts` (+ test)
- `storefront/src/cms/sections/PromoBannerSection.tsx`
- `backend/tests/Feature/Cms/CmsSf1HomepagePublicTest.php`
- `docs/roadmap/cms-sf-1-final-report.md`

---

## Admin → API → Storefront verification

| Step | Evidence |
| --- | --- |
| Draft home | `GET /api/v1/cms/homepage` → `page: null`, `sections: []` (feature test) |
| Publish snapshot | Enabled sections ordered; disabled excluded; post-publish draft edit does not leak |
| Device visibility | `device=mobile` drops desktop-only sections |
| Storefront map | Vitest: CMS hero/teaser/promo/trust mapped; unsafe href → `/deals`; disabled promo omitted |
| Browser E2E Admin edit → `/` | **SKIPPED** (constraint) |

Isolated fixtures: unit/feature tests only. No shared MySQL seed/publish performed in this checkpoint.

---

## Tests

| Suite | Result | Exit |
| --- | --- | --- |
| Backend `CmsSf1HomepagePublicTest` | **3 passed** | **0** |
| Storefront vitest (`homepage`, `homepage-cms-map`, `section-utils`) | **13 passed** (3 files) | **0** |

---

## Remaining gaps

- Homepage not published in local shared DB → storefront shows catalog-safe shell (expected).
- Browser E2E Admin visual builder → publish → `/` **SKIPPED**.
- `PageRenderer` still used for non-home CMS pages / journal bridge; home prefers premium `HomePageView`.
- AI / best-seller rails stay empty unless catalog provides real data (no invented rankings).
- Journal CMS page slug + article publish still ops-dependent for full content.

---

## Status

| Criterion | Result |
| --- | --- |
| CMS → storefront connection | **PASS** |
| Draft never public | **PASS** |
| No Design product/marketing bleed (fixtures off) | **PASS** |
| Safe URLs | **PASS** |
| Focused tests | **PASS** |
| Browser E2E | **SKIPPED** → overall **PARTIAL** on live ops proof |

**Checkpoint:** **PASS** (implementation) / **PARTIAL** (no browser E2E)  
**Public launch:** **NOT READY**

## STOP

CMS-SF-1 complete. No deploy/commit.
