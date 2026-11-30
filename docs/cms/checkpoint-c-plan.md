# Checkpoint C — Implementation Plan

**Date:** 2026-11-17  
**Status:** Executing

## Audit summary

Phase 20 HTTP CMS + Checkpoint B schema/services exist. Gaps: section reorder/enable/delete HTTP, page duplicate/archive/restore, preview tokens, schedule processor, global/media/nav/forms APIs, schema listing, Form Requests/Resources, admin schema-driven editor, About/Journal/Help draft seeds.

## Approach

1. **Extend, don’t rebuild** — wire `CmsPageService` methods already present; add missing domain ops.
2. **Coarse RBAC preserved** — `cms.view` / `cms.manage` / `cms.publish` via `staff:` middleware; audit via `AuditLogger`.
3. **Schema-driven admin** — one React form renderer driven by `SectionRegistry` API; no 31 hardcoded forms.
4. **No storefront PageRenderer** — preview API returns structured draft JSON only (Checkpoint D renders).
5. **No visual canvas** — Checkpoint E.
6. **Seeds stay draft** — About / Journal / Help EN drafts, never auto-published.
7. **Reserved slugs** — block CMS collisions with `/shop`, `/brands`, commerce/auth routes.

## Delivery order

C.02–C.08 APIs → C.09–C.11 media/nav/forms → C.12 admin → C.13 seeds → C.14–C.16 security/tests → C.17 docs.
