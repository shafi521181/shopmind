# Checkpoint F — Architecture

**Date:** 2026-11-17

## Goal

Complete dynamic storefront integration: homepage CMS composition, commerce/AI section renderers, public navigation, promotions listing, published-snapshot isolation, and optional storefront revalidation.

## Data ownership

| Concern | Owner |
|---------|-------|
| Page composition, copy, layout, media refs | CMS |
| Prices, stock, product status | Catalog / Inventory |
| Discount eligibility | Promotion engine (`/promotions/quote`) |
| AI recommendations | AI APIs (session-bound); featured catalog fallback only |
| Header/footer links | CMS navigation when published; code defaults otherwise |

## Storefront composition

```
/  → CmsPageBridge(slug=home) → PageRenderer (published sections)
   ↘ fallback HomePageView (Design hybrid fixtures)
```

Chrome: `StorefrontShell` loads published `header` / `footer` menus via `GET /cms/navigation/{location}`.

## Publish safety

1. `assertPublishableSections` allowlist (30 types; `corporate_rfq_form` deferred)
2. `publicBySlug` serves **published_snapshot** when present (draft edits never leak)
3. Optional `CmsStorefrontRevalidationService` → `POST /api/revalidate/cms` with server secret

## New public APIs

- `GET /api/v1/cms/navigation/{location}`
- `GET /api/v1/promotions/campaigns/active`
