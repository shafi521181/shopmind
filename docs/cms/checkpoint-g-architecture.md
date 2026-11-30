# Checkpoint G — Architecture

**Date:** 2026-11-17

## Verified F baseline

- 31 storefront section renderers (incl. `corporate_rfq_form`)
- Publish allowlist aligned backend + admin + storefront
- Public nav + active campaigns APIs
- Homepage `CmsPageBridge` + Design fallback
- Snapshot isolation + optional revalidation

## G additions

| Area | Implementation |
|------|----------------|
| Homepage draft seed | `CmsHomepageSeeder` — Stitch 01–14 (+ newsletter/CTA), never auto-publish |
| Shop editorial | `shop-editorial` CMS page injected above catalog when published |
| Navigation | Nested `parent_id` admin UX + mega-menu / mobile submenu |
| AI recommend | Session `POST /ai/recommend` with explicit featured fallback labeling |
| Corporate RFQ | CMS form `corporate_rfq` + publishable CTA section |
| SEO | Next `sitemap.ts` + `robots.ts` (disallow preview/account/checkout/api) |
| Design QA | Playwright overflow + screenshot capture (`e2e/design-parity.spec.ts`) |

## Ownership rules preserved

CMS = editorial presentation. Catalog/inventory/pricing/checkout/auth remain DOMAIN services.
