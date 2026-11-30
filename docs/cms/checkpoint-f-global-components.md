# Checkpoint F — Global Components

## Navigation

- Staff manages menus (`header`, `footer`, …) via existing CMS nav APIs
- Storefront reads **published** menus only: `GET /cms/navigation/{location}`
- Fallback: `storefront/src/config/navigation.ts` canonical Stitch nav
- Wired through `StorefrontShell` → `SiteHeader` / `SiteFooter` props

## Announcement bar

- Global chrome still uses `defaultAnnouncement` (code) for utility bar stability
- Page-level `announcement_bar` section type available in PageRenderer for CMS pages

## Global sections

- Admin Global Sections page lists **dependent pages** via `GET /staff/cms/global-sections/{id}` (`page_sections.page`)
- Draft global edits do not rewrite published page snapshots
- Builder attach/detach unchanged from Checkpoint E
