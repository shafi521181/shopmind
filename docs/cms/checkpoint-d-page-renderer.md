# Checkpoint D — PageRenderer

## Location

`storefront/src/cms/PageRenderer.tsx`  
`storefront/src/cms/CmsPageBridge.tsx`  
`storefront/src/services/cms-page.ts`

## Responsibilities

1. Accept `ResolvedCmsPage` (source, page, filtered sections, seo, preview flag)
2. Render ordered section components via frontend registry
3. Pass articles into `blog_grid`
4. Show preview banner when `isPreview`
5. Empty-state when no enabled sections
6. Map SEO via `cmsSeoToMetadata` for Next `generateMetadata`

## Section filtering (before render)

`filterPublicSections` in `section-utils.ts`:

- Drop `is_enabled === false`
- Apply `visibility.desktop` / `visibility.mobile`
- Sort by `sort_order`

Public API also filters enabled sections server-side; client filter is defense-in-depth for preview payloads.

## Device

Bridge defaults to `desktop`. Callers may pass `device: "mobile"` for mobile visibility tests.
