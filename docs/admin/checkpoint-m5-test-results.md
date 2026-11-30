# Checkpoint M5 — Test Results

## Laravel Feature Tests (`tests/Feature/Cms`)

Executed `php artisan test tests/Feature/Cms`: **28 passed (192 assertions)** across:
- `CmsCheckpointBSchemaTest` (8 tests)
- `CmsCheckpointCApiTest` (8 tests)
- `CmsCheckpointFPublicApisTest` (3 tests)
- `CmsCheckpointGHomepageSeedTest` (2 tests)
- `CmsPublishableSectionsTest` (2 tests)
- `M5VisualCmsTest` (5 new tests: media URL + HTML/URL sanitization, batch save + multi-locale `(slug, locale)` + `og_image_path` + preview URL, global section draft/publish + RBAC, redirects CRUD + `contact` form seeder, homepage seed publish + rollback)

## Admin Tests & Build

- `npm test -- --run`: **22 files passed (27 tests)** including new `PageDirectoryPage.test.tsx` and `SchemaDrivenSectionForm.test.tsx`
- `npx tsc --noEmit`: **0 errors**
- `npm run build`: **success** (`index` 564.75 kB / 135.63 kB gzip; `VisualBuilderPage` lazy chunk 75.78 kB)

## Storefront Tests & Build

- `npx tsc --noEmit`: **0 errors**
- `npm test -- --run`: **26 files passed (64 tests)**
- `npm run build` (`next build`): **success** (First Load JS shared: 103 kB; `/`, `/[slug]`, `/preview/cms`, `/api/revalidate/cms`, `/about`, `/help`, `/contact`, `/journal`, `/returns` built cleanly)

## Browser E2E Verification (`browser-use` against live :5174, :3000, :8000)

1. Initial run caught `useBlocker must be used within a data router` (fixed by replacing with `beforeunload` + Exit confirmation dialog in both `VisualBuilderPage` and `ProductEditorPage`).
2. Second run confirmed: Visual Builder 3-panel layout, Move Up/Down, Hide/Show, Duplicate, Delete, Save Draft + reload persistence, Draft Preview (`/preview/cms?token=...`), Submit → Approve → Publish to `/` (`data-cms-source="cms"`), Revision restore + republish, Global `site-announcement` publish updating storefront top bar, Navigation/Forms/SEO pages, and `/about`, `/help`, `/contact` 200 OK. Caught Add-section stale-closure bug + empty-snapshot rollback bug.
3. Third run (post-fix) confirmed Add Section `16 → 17 → 17 (3s later) → 16` with **0 console errors** and clean 16-section published Homepage snapshot.
