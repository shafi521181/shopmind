# Checkpoint E — Implementation Plan

**Date:** 2026-11-17

## Audit findings

- Admin has form `SectionBuilderPage` at `/content/cms/builder?page=` — not a canvas
- APIs for sections/reorder/preview/publish/media/globals already exist (Checkpoint C)
- Storefront has 12 section renderers; 19 deferred
- No DnD library in admin — add `@dnd-kit/core` + `@dnd-kit/sortable` (accessible, small)

## Approach

1. Full-bleed Visual Builder route `/content/cms/visual/:pageId` (outside CMS subnav)
2. Three panels + toolbar wired to real APIs
3. Canvas uses admin-side Stitch-token previews (storefront remains SSR source of truth); Preview opens token URL
4. Section library = publishable types only (match storefront renderers)
5. Backend publish validation rejects non-publishable enabled section types
6. Keep form SectionBuilder as secondary; link Pages → Visual Builder
