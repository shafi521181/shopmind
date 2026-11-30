# Checkpoint D — Architecture

**Date:** 2026-11-17  
**Scope:** Storefront PageRenderer + CMS integration for About → Journal → Help while preserving Stitch DesignViews as unpublished fallback.

## Inspection summary

- Storefront: Next.js 15 App Router under `storefront/src/app/(storefront)`
- Chrome: `StorefrontShell` (header/footer/AI) — **unchanged**
- About / Journal / Help were fixture DesignViews only; `liveCmsPage` unused
- Checkpoint C APIs provide published pages, preview tokens, articles, forms

## Rendering flow

```
Route page.tsx
  → generateMetadata (CMS SEO if published, else static)
  → CmsPageBridge(slug, fallback=DesignView)
       → resolvePublishedCmsPage (public API, hybrid fallback)
       → if published + sections: PageRenderer + section registry
       → else: DesignView (explicit Design parity fallback)
```

Preview: `/preview/cms?token=` → `resolveCmsPreview` → `PageRenderer` + noindex banner.

## Ownership

| Concern | Owner |
|---------|--------|
| Page composition / copy | CMS published snapshot |
| Stitch visual system | DesignViews + section components using same tokens |
| Articles records | `cms_articles` API (not duplicated in section JSON) |
| Orders on Help rail | DOMAIN — sign-in CTA only |
| Prices / stock | Never from CMS |
| Nav / footer | StorefrontShell (CMS menus deferred) |

## Caching

- `withLiveFallback` hybrid mode; no public caching of preview tokens
- Published fetch is request-time; Next can add `revalidate` later without redesign
- Drafts never appear on public slug routes (API 404 → DesignView fallback)

## Compatibility fallback (documented)

Until Admin **publishes** Checkpoint C draft pages (`about`, `journal`, `help`), the storefront continues to render the approved DesignViews. This is intentional — not silent CMS content.
