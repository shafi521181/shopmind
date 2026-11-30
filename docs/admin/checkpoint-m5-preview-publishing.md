# Checkpoint M5 — Preview & Publishing Workflow

## Draft vs Published Isolation

- Editing in Visual Builder mutates draft `cms_sections` / `cms_pages` and saves atomically via `POST /staff/cms/pages/{id}/sections/batch`.
- Public storefront routes consume `cms_pages.published_snapshot` (frozen at publish time) so draft edits never appear publicly.

## Secure Draft Preview

- `POST /staff/cms/pages/{id}/preview-token` issues a SHA-256 hashed, time-limited token (`cms_preview_tokens`) and returns `preview_path: /preview/cms?token=...`.
- Storefront `/preview/cms?token=...` renders a sticky `Preview mode — unpublished draft. Not indexed.` banner with `robots: noindex, nofollow`.
- Supports device scoping (`desktop` / `mobile`), `revision_version` preview, and inline **Live frame** inside the Visual Builder.

## Approval & Revisions

- Workflow (`require_approval_to_publish = true`): `Draft` → `Submit` (`in_review`) → `Approve` (`approved`) → `Publish` (`published`) or `Schedule`.
- Visual Builder displays explicit blocker reason when Publish is gated by approval or `cms.publish` permission.
- Revisions drawer lists all snapshots, computes changed keys (`compareRevisions`), previews any revision, and restores snapshots cleanly via `rollback()` (including empty-section initial snapshots).
- Schedules page supports viewing, cancelling pending schedules, and `Process due now`.
