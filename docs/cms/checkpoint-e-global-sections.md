# Checkpoint E — Global Sections in the Builder

## APIs reused

- `listGlobalSections`
- `attachGlobalSection` / detach via upsert clearing `global_section_id`
- Existing revision + published snapshot model (Checkpoint B/C)

## Builder UX

- Inspector: Attach global / Detach global
- Outline shows `global_section_id` when present
- Library remains page-local section types; globals are attached separately after creation in the Global Sections admin surface

## Safety

- Draft edits to a page-local copy do not mutate the global definition unless editing the global resource itself
- Publishing a page snapshots section content; published storefront uses authorized published snapshot
- A draft edit to a global section definition does not silently rewrite already-published page snapshots

## Limitations

- No multi-page dependency graph UI in Checkpoint E (list of dependent pages deferred)
- Creating a brand-new reusable global definition still uses the existing Global Sections CMS page; builder attaches existing globals
