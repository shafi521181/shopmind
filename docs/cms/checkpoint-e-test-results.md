# Checkpoint E — Test Results

**Date:** 2026-11-17

## Commands & results

### Laravel CMS feature suite

```text
cd backend
php artisan test --testsuite=Feature --filter=Cms
```

**Result:** PASS — 23 tests, 184 assertions  
Includes Checkpoint B/C regression, promotions RBAC overlap suite slice, and `CmsPublishableSectionsTest` (reject unpublishable + allow publishable).

### Admin builder unit tests + typecheck

```text
cd admin
npx tsc -b --pretty false
npm test -- --reporter=verbose src/features/cms/builder
```

**Result:** PASS — `tsc` exit 0; Vitest 2 files / 2 tests (history undo/redo, publishable allowlist).

### Storefront CMS tests

```text
cd storefront
npx tsc --noEmit -p tsconfig.json
npm test -- --run src/cms
```

**Result:** PASS — Vitest 2 files / 7 tests (`section-utils`, `PageRenderer`).

## Design parity

| Surface | Method | Finding |
|---------|--------|---------|
| About / Journal / Help | Checkpoint D PageRenderer + DesignView fallback | Unchanged; builder preview tokens reuse same path |
| Admin canvas | Stitch-token section previews | Compositional orientation only — **not** pixel-perfect storefront parity |
| Homepage commerce rails | Deferred types | Blocked from publish until Checkpoint F renderers |

No claim of pixel-perfect builder↔Stitch screenshot parity; true visual QA uses storefront preview + Design HTML references.

## Known test note

Publish gate must call `$page->load('sections')`. Using `loadMissing` after an empty eager-load previously skipped the unpublishable check (fixed in Checkpoint E).
