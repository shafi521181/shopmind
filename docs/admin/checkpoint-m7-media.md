# Checkpoint M7 — Media Library

## Catalog Product Media (`GET /api/v1/staff/catalog/media`, `PATCH /api/v1/staff/catalog/media/{media}`)
- **Eliminated N+1 Bottleneck**: Replaced the legacy 40-request `getProduct()` fanout in `MediaLibraryPage.tsx` with a single server-paginated `AdminMediaController::index()` query eager-loading `product:id,name,slug,status`.
- **Captured Metadata**: Additive columns on `product_media` (`original_filename`, `mime`, `size_bytes`, `width`, `height`) captured on upload in `MediaService::upload()`.
- **UI Capabilities**: Grid / List view toggle, search (`q`), MIME type filter, `loading="lazy"` thumbnail rendering (never eagerly fetching full-res grids), Media Inspector Drawer with editable `alt_text` and `is_primary`, Copy URL action, and confirmed deletion.

## CMS Media Library (`CmsMediaPage.tsx`, `CmsMediaLibraryService.php`)
- **Server Filtering & Tracking**: Added `mime` and `in_use` (`used` / `unused`) query filters plus eager-loaded `usages` counts and references.
- **Published Reference Protection**: Extended `CmsMediaLibraryService::publishedUsageCount()` to inspect both short morph aliases (`page`, `section`, `article`, `global_section`) and FQN model classes (`CmsPage::class`, `CmsSection::class`, `CmsArticle::class`, `CmsGlobalSection::class`). Deleting referenced media on published content is blocked `422 cms_media_in_use`.
- **UI Capabilities**: Grid / List view toggle, search/MIME/usage filters, Inspector Drawer replacing `window.prompt()` for `alt_text`, usage reference list, Copy URL, and safe delete confirmation dialog.
