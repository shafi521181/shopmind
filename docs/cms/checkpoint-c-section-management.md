# Checkpoint C — Section Management

## Capabilities

- List / upsert / update / duplicate / delete sections on a page
- Atomic reorder (`POST .../sections/reorder` inside a DB transaction)
- Enable / disable (`is_enabled`)
- Desktop / mobile visibility JSON
- Layout variant + content + layout/style/data_source validated by `SectionRegistry`
- Link to / detach from global sections
- Optimistic concurrency via page `lock_version`

## Schema-driven admin

`GET /staff/cms/section-schemas` returns all 31 registry definitions.  
Admin `SchemaDrivenSectionForm` renders fields from `default_config` / content (text, boolean, JSON for complex/repeatable structures), layout variants, and data sources — not 31 hardcoded forms.

## Global sections

- Create/edit reusable configs
- Attach to a page section via `global_section_id`
- Detach copies content locally and clears the FK
- Updates do **not** rewrite `published_snapshot` on already-published pages
- Optional `sync_linked_drafts` refreshes linked draft sections only

## Validation

- Unknown types soft-accepted for legacy Phase 20 rows; strict mode for new globals
- Commerce authority keys stripped (`inventory`, `stock`, `payment`, `price_override`)
- Invalid layout variants rejected
