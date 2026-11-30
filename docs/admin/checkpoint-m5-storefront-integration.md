# Checkpoint M5 — Storefront Integration

## End-to-End Flow

`Admin Visual Builder → Save Draft (batch) → Preview (/preview/cms?token=...) → Submit / Approve / Publish → published_snapshot + Revalidation hook → Next.js PageRenderer`

## Key Storefront Fixes in M5

1. **`next.config.ts`:** Whitelisted backend `/storage/**` hostnames (`127.0.0.1:8000`, `localhost:8000`, `NEXT_PUBLIC_API_ORIGIN`) for Next.js `<Image>`.
2. **Cache & Freshness:** Storefront CMS API calls (`liveHomepage`, `liveCmsPage`, `liveCmsGlobals`, `liveCmsArticles`) pass `cache: "no-store"` + `next: { tags: [...] }`, ensuring newly published CMS edits reflect on refresh even when `CMS_REVALIDATE_SECRET` is unset locally, while still supporting `/api/revalidate/cms` tag/path invalidation.
3. **SEO Metadata (`PageRenderer::cmsSeoToMetadata`):** Fixed `canonical` / `canonical_url` mismatch, removed invalid `/en/{slug}` fallback canonicals, plumbed `og_image_url` (`openGraph.images`), `keywords`, and `noindex`.
4. **Dynamic Custom Pages & Redirects (`app/(storefront)/[slug]/page.tsx`):** Resolves `SeoRedirect` (`/cms/redirects/resolve`) and published custom CMS pages without intercepting static commerce/auth routes.
5. **Template Coverage:** `CmsPageBridge` added to `/contact` and `/returns`; safe `CmsEditorialBand` slots added to `/categories`, `/brands`, `/brands/[slug]`, `/deals`, `/corporate`, `/help/faq`, `/cart`, `/checkout`, `/account`, `/ai`, `/search`, `/compare` without exposing transactional state.
