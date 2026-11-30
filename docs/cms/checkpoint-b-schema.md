# Checkpoint B — CMS Schema & Domain Foundation

**Status:** Complete  
**Date:** 2026-11-17  
**Scope:** Additive database schema, Eloquent models, section registry, publishing foundation.  
**Out of scope:** Admin UI (C), storefront section renderers (D), full media/nav/forms UX (E+).

## Goals

Extend Phase 20 CMS so every manageable page section supports typed configuration, ordering, visibility, schema versioning, global reuse, draft/published separation, scheduling, and audit attribution — without third-party page builders and without breaking existing rows.

## Migration

| File | Type |
|------|------|
| `backend/database/migrations/2026_11_17_061600_extend_cms_dynamic_sections_checkpoint_b.php` | Additive only |

Applied safely with `php artisan migrate` (not `migrate:fresh`). See [migration-safety.md](./migration-safety.md).

## Tables modified

### `cms_pages`

| Column | Purpose |
|--------|---------|
| `scheduled_publish_at` | Future publish time (Asia/Dhaka aware at service layer) |
| `archived_at` | Soft archive marker |
| `created_by` / `updated_by` | Audit FKs → `users` |
| `lock_version` | Optimistic concurrency |
| `published_snapshot` | Frozen page+sections JSON at last successful publish |

### `cms_sections`

| Column | Purpose |
|--------|---------|
| `schema_version` | Versioned section config contract |
| `layout_variant` | Named layout from registry |
| `is_enabled` | Soft on/off (public APIs omit disabled) |
| `visibility` | JSON `{desktop, mobile}` |
| `layout` / `style` / `data_source` | Validated JSON config bags (not one unstructured blob for everything) |
| `global_section_id` | FK → `cms_global_sections` |
| `created_by` / `updated_by` | Audit FKs |

Content remains in the Phase 20 `content` JSON column (typed per registry schema). Layout/style/data_source are separate columns so commerce-authority and presentation concerns stay separable.

### `cms_articles`

Adds `scheduled_publish_at`, `archived_at`, `created_by`, `updated_by`, `lock_version`.

### `cms_revisions`

Adds `label`, `change_summary`, `includes_sections` so publish/rollback can restore section trees.

## Tables created

| Table | Role |
|-------|------|
| `cms_section_schemas` | Persisted registry definitions (type + version unique) |
| `cms_section_templates` | Reusable starter configs |
| `cms_global_sections` | Site-wide reusable sections |
| `cms_publication_schedules` | Pending/processing/done schedules for page\|article |
| `cms_media_assets` | Media library foundation |
| `cms_media_usages` | Polymorphic media references |
| `cms_navigation_menus` / `cms_navigation_items` | Nav CMS foundation |
| `cms_form_definitions` / `cms_form_submissions` | Form CMS foundation |

## Domain models

| Model | Notes |
|-------|-------|
| `CmsPage` | `sections`, `enabledSections`, schedules, `isPubliclyVisible()`, `bumpLockVersion()` |
| `CmsSection` | page + globalSection; `scopeEnabled` / `scopeForDevice` |
| `CmsArticle` | Extended audit/schedule fields |
| `CmsRevision` | Labels + section-aware snapshots |
| `CmsSectionSchema` / `CmsSectionTemplate` | Registry persistence |
| `CmsGlobalSection` | Shared section instances |
| `CmsPublicationSchedule` | Schedulable queue rows |
| `CmsMediaAsset` / `CmsMediaUsage` | Media + usages |
| `CmsNavigationMenu` / `CmsNavigationItem` | Menus |
| `CmsFormDefinition` / `CmsFormSubmission` | Forms |

## Services

- `SectionRegistry` — code-first types, aliases, validation, defaults, layout variants, data sources
- `CmsSectionSchemaSync` + `cms:sync-section-schemas` — upsert registry → `cms_section_schemas`
- `CmsPageService` — create/upsert/reorder/enable/delete sections; workflow; publish/schedule; public filtering; rollback with sections
- `CmsRevisionService` — version history including section snapshots

## Publishing foundation

Workflow enum (`CmsWorkflowStatus`): `draft` → `in_review` → `approved` → `scheduled` → `published` → `archived`.

| Concern | Behavior |
|---------|----------|
| Draft vs public | Public APIs require `status=published` + `workflow_status=published` + `published_at <= now` |
| Disabled sections | Omitted from public payloads |
| Scheduled publish | Sets `workflow_status=scheduled`, keeps `status=draft`, inserts `cms_publication_schedules` row — **does not** expose content |
| Publish | Writes `published_snapshot`, revision with `includes_sections`, promotes workflow |
| Rollback | Restores page fields + sections from revision snapshot → draft |

## Phase 20 compatibility

- Existing `cms_pages` / `cms_sections` / `cms_articles` / `cms_revisions` / `seo_redirects` retained
- New columns nullable or defaulted (`is_enabled=true`, `schema_version=1`, `visibility` null → both devices)
- Legacy section type aliases (`hero` → `hero_slider`, `faq` → `faq_accordion`, etc.)
- Staff CMS API routes unchanged; upsert accepts Phase 20 payloads
- Commerce keys (`inventory`, `stock`, `payment`, `price_override`) stripped on write

## Rollout order (rendering later)

Checkpoint D will wire storefront rendering in: **About → Journal → Help Center**. Registry already includes types for those pages (`editorial_hero`, `rich_text`, `image_text_split`, `faq_accordion`, `ai_search_banner`, `help_order_rail`, `blog_grid`, …).
