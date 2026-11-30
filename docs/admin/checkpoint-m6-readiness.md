# Checkpoint M6 — Readiness

## M5 Exit Criteria

- [x] Primary Visual Builder navigation & unified CMS directory
- [x] 3-panel Visual Builder (structure outline, responsive/live-frame canvas, schema-driven inspector)
- [x] Section CRUD, Up/Down, DnD, Show/Hide, Duplicate, Delete, Atomic Batch Save, Undo/Redo
- [x] All 31 SectionRegistry types verified across backend, Admin, and Storefront
- [x] Homepage 16-section CMS integration + Draft/Publish + Storefront live rendering verified
- [x] 18 approved page templates audited & safe CMS integration wired without exposing transactional state
- [x] Global sections (`announcement_bar`, `global_footer_cta`) draft/publish + Navigation mega-menu management
- [x] Secure draft preview, SEO metadata (`og_image_path`, `canonical_url`, `noindex`, redirects), HTML/URL sanitization, RBAC
- [x] Browser E2E verification + Laravel/Admin/Storefront tests passing

## Deferred / Recommended for Later Phases (Do NOT Start M6 Without Approval)

1. Server-side WYSIWYG rich-text toolbar (currently sanitized HTML/plain textarea + blocks)
2. Multi-locale `bn` full storefront dictionary switcher integration on SSR routes
3. Reusable `cms_section_templates` preset UI beyond schema defaults
4. Visual Builder live drag-drop inside the storefront iframe (currently schematic outline + live preview toggle)
5. Remaining non-CMS Admin entry chunk code-splitting (core `index` still 564.75 kB)

## STOP

**Do not start M6 without explicit user approval. Do not deploy.**
