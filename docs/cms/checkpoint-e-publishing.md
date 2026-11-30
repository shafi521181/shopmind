# Checkpoint E — Draft, Preview & Publishing

## Draft save

- Explicit **Save draft** persists reorder + section upserts with `lock_version`
- Local undo/redo via `useBuilderHistory` (not server history)
- `beforeunload` warning when dirty
- HTTP 409 → conflict toast; operator must reload (no silent overwrite)

## Preview

- Issues preview token via existing API
- Opens storefront `CMS_STOREFRONT_PREVIEW_URL` / `VITE_STOREFRONT_URL` + `/preview/cms?token=`
- Public storefront without token continues to show only published content

## Workflow toolbar

| Action | Permission | Backend |
|--------|------------|---------|
| Submit for review | cms.publish / manage flow | existing submit |
| Approve | cms.publish | existing approve |
| Publish | cms.publish | publish + **assertPublishableSections** |
| Schedule | cms.publish | schedule at datetime (app timezone) |
| Revisions / rollback | cms.publish | list + rollback |

## Publish gate (Checkpoint E)

`CmsPageService::assertPublishableSections` reloads sections with `load('sections')` (not `loadMissing`) and rejects enabled types outside `shopmind.cms.publishable_section_types`.

Error code: `cms_unpublishable_sections`.
