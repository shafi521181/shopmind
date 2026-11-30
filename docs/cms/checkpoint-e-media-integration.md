# Checkpoint E — Media Integration

## Reuse

Builder opens `MediaPickerModal`, which calls existing staff CMS media APIs (list / upload / metadata). No second media table.

## Capabilities in builder

- Select asset for section content media fields
- Upload new assets (authorized staff)
- Preview thumbnail + filename
- Alt text editing remains on CMS Media page (`CmsMediaPage`)
- Delete respects backend usage/safe-deletion rules

## Rendering

- Admin canvas shows media URL when present in section content
- Public responsive images remain storefront `PageRenderer` / Next image pipeline responsibility

## Auth

Media mutations require `cms.manage` (or existing media permission mapping from Checkpoint C). Secrets stay server-side; no `VITE_*` storage keys.
