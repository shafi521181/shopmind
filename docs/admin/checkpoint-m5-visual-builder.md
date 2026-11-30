# Checkpoint M5 — Visual Builder

**Primary Entry:** `/content/cms` → **Visual edit** (`/content/cms/visual/:pageId`)  
**Homepage Shortcut:** `/content/cms/homepage` → **Edit in Visual Builder**

## Three-Panel Architecture

1. **Left Panel (`BuilderOutline`)**
   - Live section search filter
   - Drag-and-drop reorder (`@dnd-kit`) + explicit **↑ / ↓** step buttons
   - Show/Hide visibility toggle, Duplicate, Delete (with confirmation), `+ Add section` modal (31 publishable types)
2. **Center Panel (`BuilderCanvas`)**
   - Viewport toggles: `desktop` (1440px), `laptop` (1280px), `tablet` (768px), `mobile` (390px)
   - Toggle between Schematic View (thumbnail/style/badge cards) and **Live frame** (iframe pointing to `/preview/cms?token=...`)
3. **Right Panel (`BuilderInspector` + `SchemaDrivenSectionForm`)**
   - Enabled, desktop/mobile device visibility toggles
   - `layout_variant` & `data_source` (+ category/brand slug input)
   - Constrained design tokens (`style.background`, `style.spacing`, `style.alignment`)
   - Structured editors for CTAs, Media (top-level & per-item/slide), and array items (`slides`, `items`, `chips`, `links`)
   - Global section selector dropdown + real `detachGlobalSection` API

## Stability & Safety

- Atomic `POST /staff/cms/pages/{page}/sections/batch` draft save keeps Undo/Redo stack (`useBuilderHistory`) and active selection intact.
- Unsaved changes warning via `beforeunload` + Exit confirmation dialog (safe under `<BrowserRouter>`).
- SEO & Settings drawer includes `og_image_path` media picker, `canonical_url`, `noindex`, `template`, `locale`, and SERP preview.
- Revisions drawer includes version history, key diff (`compareRevisions`), revision-specific draft preview, and Rollback.
