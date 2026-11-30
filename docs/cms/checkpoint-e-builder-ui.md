# Checkpoint E — Visual Builder UI

**Route:** `/content/cms/visual/:pageId`  
**Entry:** Admin → Content → CMS Pages → “Visual builder” link  
**Component:** `admin/src/features/cms/builder/VisualBuilderPage.tsx`

## Layout

| Region | Component | Responsibility |
|--------|-----------|----------------|
| Toolbar | header in `VisualBuilderPage` | Title, status, dirty flag, undo/redo, viewports, save, preview, submit/approve/publish/schedule, settings, revisions, exit |
| Left | `BuilderOutline` | Search, hierarchy, DnD handles, hide/dup/delete, add section |
| Center | `BuilderCanvas` | Viewport-framed composition using `CanvasSectionPreview` |
| Right | `BuilderInspector` | Schema-driven properties, visibility, media, global attach/detach |

## Permission gating

- Shell requires any of `cms.view` | `cms.manage` | `cms.publish`
- Mutations (save, reorder, add, delete, hide) require `cms.manage`
- Submit/approve/publish/schedule/rollback require `cms.publish` (backend-enforced)

## Viewport modes

| Mode | Width |
|------|-------|
| Desktop | 1440px |
| Laptop | 1280px |
| Tablet | 768px |
| Mobile | 390px |

Viewport changes do not discard local undo history or dirty state.

## Design isolation

Builder chrome uses Admin design tokens. Canvas preview uses Warm Ivory / Charcoal / AI Violet for orientation. **Published pages render only via storefront `PageRenderer`.** True WYSIWYG uses Preview → storefront `/preview/cms?token=…`.
