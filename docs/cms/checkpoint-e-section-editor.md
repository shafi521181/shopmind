# Checkpoint E — Schema-Driven Section Editor

## Authority

`SectionRegistry` (Laravel) is the single schema source. Admin loads schemas via `GET /staff/cms/section-schemas`.

There is **no** second independent schema in the builder.

## Inspector (`BuilderInspector`)

Exposes only schema-backed fields plus:

- Section key (read-only)
- Enabled / desktop / mobile visibility
- Layout variant (from schema `layout_variants`)
- Content fields via `SchemaDrivenSectionForm`
- Data source type (from schema `data_sources`)
- Media picker entry point
- Global section attach / detach

Unsafe free-form CSS, JavaScript, or raw HTML injection controls are not exposed.

## Validation

- Required content fields and layout variants validated on upsert (backend registry)
- Publishable type allowlist enforced at publish (`assertPublishableSections`)
- Admin library only lists publishable types

## Legacy aliases

Phase 20 aliases remain canonicalized by `SectionRegistry::canonicalize` before persistence and publish checks.
