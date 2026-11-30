# Checkpoint M5 — Security

## RBAC Enforcement

| Permission | Scope |
|---|---|
| `cms.view` | Read pages, sections, revisions, global sections, media, navigation, forms/submissions, schedules, articles, redirects |
| `cms.manage` | Create/edit/duplicate/archive/restore pages & sections, upload/manage media, nav, forms, articles, redirects, issue preview tokens |
| `cms.publish` | Approve/reject/publish/rollback pages, publish globals, process/cancel schedules, approve/publish articles |

Verified in `M5VisualCmsTest`: `StaffRole::Support` (`cms.view`) can read `/staff/cms/articles` and `/staff/cms/pages` while mutations return `403 Forbidden`.

## Sanitization & Injection Guards

- `CmsContentSanitizer` strips `<script>`, `<iframe>`, `<object>`, `<embed>`, `<style>`, `on*=` attributes, and `javascript:`/`vbscript:`/`data:` URLs across section content, HTML bodies, article HTML/links, and navigation items.
- `SectionRegistry::validatePayload` strips commerce-authority keys (`inventory`, `payment`, `stock`, `price_override`) and restricts `style` to constrained design tokens (`background`, `spacing`, `alignment`).
- Preview tokens stored as SHA-256 hashes, expire cleanly, and emit `noindex, nofollow`.
- All publish, global publish, duplicate, delete, and preview-issue actions write audit events via `AuditLogger`.
