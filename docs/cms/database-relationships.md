# CMS Database Relationships (Checkpoint B)

## ER overview

```
users
  ↑ created_by / updated_by / published_by / reviewed_by / uploaded_by / handled_by

cms_pages 1───* cms_sections *───? cms_global_sections
cms_pages 1───* cms_publication_schedules (schedulable_type=page)
cms_articles 1───* cms_publication_schedules (schedulable_type=article)

cms_revisions (polymorphic subject: page|article) — snapshot may include sections

cms_section_schemas (type, version) UNIQUE
cms_section_templates → type + schema_version (logical link to schemas)

cms_media_assets 1───* cms_media_usages (usable_type, usable_id, field_key)

cms_navigation_menus 1───* cms_navigation_items
cms_navigation_items parent_id → self (tree)

cms_form_definitions 1───* cms_form_submissions
```

## Core page ↔ section

| From | To | Cardinality | Notes |
|------|-----|-------------|-------|
| `CmsPage` | `CmsSection` | 1:N | Ordered by `sort_order` |
| `CmsPage` | `CmsSection` (enabled) | 1:N | `where is_enabled = true` |
| `CmsSection` | `CmsPage` | N:1 | `cms_page_id` FK (Phase 20) |
| `CmsSection` | `CmsGlobalSection` | N:0..1 | Optional `global_section_id`; `nullOnDelete` |

Unique section identity on a page remains Phase 20 `(cms_page_id, key)` (stable section key per page).

## Revisions & publishing

| Entity | Relationship |
|--------|--------------|
| `CmsRevision` | Soft polymorphic: `revisable_type` + `revisable_id` (`page` / `article`) |
| Publish | Stores `cms_pages.published_snapshot` + revision row with `includes_sections=true` |
| Rollback | Reads revision snapshot; rebuilds `cms_sections` for that page |
| `CmsPublicationSchedule` | Soft polymorphic (`schedulable_type` + `schedulable_id`); actions `publish` \| `unpublish` \| `archive` |

Draft working copy lives in live `cms_pages` / `cms_sections` rows. Public consumers must use `CmsPageService::publicBySlug` (or equivalent filters), never raw draft rows.

## Translations (EN / BN)

Phase 20 model: one `cms_pages` row per `(slug, locale)` (and articles similarly). Checkpoint B does not introduce a separate translation table; locale remains a first-class column. Global sections also carry `locale`.

## Media associations

`cms_media_usages` links an asset to any CMS entity:

- `usable_type` / `usable_id` — e.g. page, section, article, global_section
- `field_key` — which field references the asset (`image`, `slides.0`, etc.)
- Unique on `(asset, usable_type, usable_id, field_key)`

## Navigation & forms

- Menus uniquely keyed by `location` (header/footer/mobile/utility)
- Items support nested `parent_id` and `sort_order`
- Forms keyed by unique `key`; submissions cascade-delete with definition

## Integrity constraints

- Foreign keys on all user audit columns (`nullOnDelete`)
- Indexes on workflow-critical columns (`is_enabled`, `scheduled_publish_at`, schedule status, schema type+version)
- `cms_section_schemas` unique `(type, version)`
- `cms_global_sections.key` unique
- Media usage uniqueness prevents duplicate field bindings

## Optimistic concurrency

`cms_pages.lock_version` / `cms_articles.lock_version` bump on mutating service operations. Controllers in later checkpoints should reject stale `lock_version` on write.
