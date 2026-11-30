# Checkpoint M7 — SEO Operations

## Redirect Safety & Loop Prevention (`SeoService.php`, `SeoRedirectController.php`)
- **Internal Path Enforcement**: `normalizeInternalPath()` rejects `://`, `//`, `javascript:`, `data:`, and `vbscript:` targets with `422 unsafe_external_redirect` — preventing open redirects via CMS redirect rules.
- **Multi-Hop Loop Detection**: `assertSafeRedirect()` traverses up to 10 existing redirect hops (`A -> B -> ... -> A`) and rejects cycles with `422 redirect_loop`.

## Metadata Coverage Audit & Storefront Synchronization
- **`GET /api/v1/staff/seo/audit`**: Audits CMS pages, CMS articles, products, categories, and brands for `missing_meta_title`, `meta_title_over_60`, `missing_meta_description`, `meta_description_over_160`, and `missing_og_image`.
- **`GET /api/v1/cms/seo/settings`**: Public read-only endpoint returning only whitelisted storefront branding & SEO settings (`store_name`, `store_logo_url`, `default_title`, `default_description`, `robots_policy`, `sitemap_enabled`, `og_default_image`).
- **Storefront `sitemap.ts` & `robots.ts`**: Respect `seo.sitemap_enabled` and `seo.robots_policy` from `/cms/seo/settings` (falling back safely if API is unreachable during static build), and enrich `sitemap.xml` with published CMS articles, products, categories, and brands.
- **Admin UI (`admin/src/features/cms/SeoPage.tsx`)**: KPI summary cards, interactive SERP & Open Graph snippet preview with character counters, redirect create/edit/toggle/delete controls, and filterable Metadata Coverage Audit linking directly to Visual Builder & Product Editor.
