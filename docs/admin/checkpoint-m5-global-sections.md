# Checkpoint M5 — Global Sections & Navigation

## Global Sections (`cms_global_sections`)

- **Draft/Publish isolation:** Added `status`, `published_content`, `published_layout`, `published_style`, `published_data_source`, `published_visibility`, `published_layout_variant`, `published_at`, `published_by`.
- Draft edits never leak to `GET /api/v1/cms/global-sections` or `published_snapshot` until explicitly published via `POST /staff/cms/global-sections/{id}/publish` (requires `cms.publish`).
- Seeded drafts (`CmsGlobalSectionsSeeder`): `site-announcement` (`announcement_bar`) and `footer-concierge-cta` (`global_footer_cta`).
- `StorefrontShell.tsx` reads published globals and renders `AnnouncementBar` (fallback: `defaultAnnouncement`) and optional `GlobalFooterCtaSection` above `SiteFooter`.
- Verified live in browser: publishing `site-announcement` updated the storefront announcement banner immediately.

## Navigation & Mega-Menu (`NavigationManagerPage.tsx`)

- Header and footer menus seeded (`CmsNavigationMenusSeeder`) with nested `parent_id` mega-menu support.
- Admin now supports full item CRUD: add, inline edit, show/hide toggle, Up/Down reorder, delete, and `is_published` toggle.
- `StorefrontShell` resolves `header` and `footer` via `GET /cms/navigation/{location}` when published, falling back to `config/navigation.ts` otherwise.
