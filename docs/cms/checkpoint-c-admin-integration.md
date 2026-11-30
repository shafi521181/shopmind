# Checkpoint C — Admin Integration

## Routes (existing AdminShell)

| Path | Screen |
|------|--------|
| `/content/cms` | Page directory (+ duplicate/archive) |
| `/content/cms/builder?page=` | Section manager (schema-driven) |
| `/content/cms/global-sections` | Global sections |
| `/content/cms/media` | CMS media library (upload/search/alt/delete) |
| `/content/cms/navigation` | Navigation menus/items |
| `/content/cms/forms` | Form definitions |
| `/content/cms/schedules` | Schedule list |
| `/content/cms/homepage` | Homepage read |
| `/content/cms/articles` | Articles (Phase 20) |
| `/content/cms/seo` | Redirects |
| `/content/cms/localization` | Locale inventory |

## UX patterns reused

`PageHeader`, `CommerceSubnav`, `DataTable`, `ConfirmDialog`, `StatusBadge`, `useAuth` / `RequirePermission`, `pushToast`, unsaved `beforeunload` on section editor.

## Client

`admin/src/services/cms.ts` — full Checkpoint C API surface.  
`api-client` supports `FormData` uploads without forcing JSON Content-Type.

## Not in Checkpoint C

- Visual canvas page builder (Checkpoint E)
- Storefront `PageRenderer` consuming CMS sections (Checkpoint D)
- Live iframe design preview (token JSON preview only)
