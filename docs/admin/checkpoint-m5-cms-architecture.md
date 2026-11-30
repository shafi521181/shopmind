# Checkpoint M5 — CMS Architecture

## Scope

Enterprise Visual CMS Page Builder, global chrome management, multi-locale page/article support, SEO metadata + redirects, and live Next.js storefront integration. **M6+ not started. Not deployed.**

## Core Layers

| Layer | Components | Notes |
|---|---|---|
| Storage & Schema | `cms_pages`, `cms_sections`, `cms_revisions`, `cms_global_sections`, `cms_media_assets`, `cms_navigation_menus`, `cms_form_definitions`, `cms_articles`, `seo_redirects` | Additive migration `2026_11_18_120000_add_m5_cms_enhancements` adds `og_image_path`, composite `(slug, locale)` unique indexes, and global section `status` + published columns |
| Registry | `backend/app/Services/Cms/SectionRegistry.php` | 31 canonical types + 7 legacy aliases; commerce key stripping + HTML/URL sanitization (`CmsContentSanitizer`) + constrained `style` tokens |
| Workflow | `CmsPageService` | Optimistic `lock_version`, atomic `syncDraftSections` batch save, `published_snapshot` isolation, revisions + rollback, scheduled publish |
| Global Chrome | `CmsGlobalSectionService`, `CmsNavigationService` | Draft/publish isolation on globals (`announcement_bar`, `global_footer_cta`) and nav menus (`header`, `footer`) |
| Admin Builder | `admin/src/features/cms/builder/*` | 3-panel Visual Builder (lazy route chunks), schema-driven controls, targeted media picker, Undo/Redo, SEO/Revisions drawers |
| Storefront | `storefront/src/cms/*`, `StorefrontShell` | `PageRenderer` (all 31 section types), `CmsPageBridge`, `CmsEditorialBand`, `[slug]` catch-all + SEO redirects, `/preview/cms` token renderer |

## Preserved Boundaries

Cart totals, product prices, inventory stock, order states, payments, and customer data are never editable via CMS.
