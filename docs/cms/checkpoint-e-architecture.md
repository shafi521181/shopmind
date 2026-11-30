# Checkpoint E — Architecture

**Date:** 2026-11-17

## Goal

Enterprise visual CMS page builder inside the existing Admin Panel, wired to Checkpoint B–D APIs, without a third-party page-builder product.

## Route

- **Visual builder (full-bleed):** `/content/cms/visual/:pageId`
- **Form editor (legacy Checkpoint C):** `/content/cms/builder?page=`

## Stack

| Layer | Choice |
|-------|--------|
| Admin UI | React + Vite (existing) |
| DnD | `@dnd-kit/core` + `@dnd-kit/sortable` (accessible, small) |
| Schemas | `GET /staff/cms/section-schemas` + `SchemaDrivenSectionForm` |
| Persistence | Existing page/section/reorder/publish APIs |
| True preview | Storefront `/preview/cms?token=` |
| Publish gate | `shopmind.cms.publishable_section_types` |

## Panels

1. Left — `BuilderOutline` (search, DnD, hide/dup/delete)
2. Center — `BuilderCanvas` (viewport widths, Stitch-token previews)
3. Right — `BuilderInspector` (schema form, visibility, media, global)

Toolbar: undo/redo, viewports, save draft, preview, settings, submit/approve/publish/schedule, revisions, exit.

## Design isolation

Builder chrome uses Admin DS. Canvas preview uses Warm Ivory / Charcoal / AI Violet tokens for orientation. **Published storefront rendering remains Next.js PageRenderer** — not the admin canvas.

## Publish safety

`CmsPageService::assertPublishableSections` always `$page->load('sections')` before checking against `shopmind.cms.publishable_section_types`, so a stale empty relation cannot bypass the gate.

## Key admin paths

- `admin/src/features/cms/builder/*`
- Route: `content/cms/visual/:pageId` in `admin/src/routes/index.tsx`
- Page directory link in `PageDirectoryPage.tsx`

## Publish safety

`CmsPageService::assertPublishableSections` always `$page->load('sections')` before checking against `shopmind.cms.publishable_section_types`, so a stale empty relation cannot bypass the gate.

## Key admin paths

- `admin/src/features/cms/builder/*`
- Route: `content/cms/visual/:pageId` in `admin/src/routes/index.tsx`
- Page directory link in `PageDirectoryPage.tsx`
