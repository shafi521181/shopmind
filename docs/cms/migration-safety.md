# Checkpoint B — Migration Safety

## Commands used

```bash
# Development DB only — additive migrate
cd backend
php artisan migrate --force --no-interaction

# NEVER used (and must not be used for Checkpoint B)
# php artisan migrate:fresh
# php artisan migrate:refresh
# php artisan db:wipe
```

## Safety properties

| Property | How ensured |
|----------|-------------|
| Additive only | New columns + new tables; no `dropColumn`/`dropTable` in `up()` |
| No data loss | Existing Phase 20 rows keep all prior columns; new columns nullable or defaulted |
| Reversible | `down()` drops only Checkpoint B additions (for local rollback experiments) |
| FK order | `cms_global_sections` created before `cms_sections.global_section_id` FK |
| Indexes | Added on hot filters without unique changes that would collide with legacy data |
| Secrets | Migration contains no credentials |

## Defaults for existing rows

After migrate:

- `cms_sections.is_enabled` = `true` (existing homepage/sections stay visible)
- `cms_sections.schema_version` = `1`
- `cms_sections.visibility` = `NULL` → treated as desktop+mobile visible in code
- `cms_pages.lock_version` = `1`
- Audit FKs (`created_by`, `updated_by`) = `NULL` until next write

## Compatibility with Phase 20 CMS data

1. **Tables retained:** `cms_pages`, `cms_sections`, `cms_articles`, `cms_revisions`, `seo_redirects`, promotion/rewards tables untouched by this migration.
2. **API payloads:** Staff section upsert still accepts `{ key, type, content, sort_order, is_homepage }`; new fields optional.
3. **Type aliases:** Legacy `hero` / `faq` etc. normalize via `SectionRegistry::canonicalize`.
4. **Public homepage:** Continues to work; controller filters `is_enabled` (all legacy rows default enabled).
5. **Workflow:** Existing draft → review → approve → publish path unchanged; schedule path is additive.

## Pre-migrate checklist (ops)

1. Confirm `.env` points at the intended **development** database.
2. Backup if the DB contains non-disposable content.
3. Run `php artisan migrate` and confirm only `2026_11_17_061600_extend_cms_dynamic_sections_checkpoint_b` is pending/applied.
4. Optionally run `php artisan cms:sync-section-schemas` to populate `cms_section_schemas`.
5. Run `php artisan test --filter=Cms`.

## Applied on 2026-11-17

```
2026_11_17_061600_extend_cms_dynamic_sections_checkpoint_b ... DONE (~22s)
```

Exit code: 0.
