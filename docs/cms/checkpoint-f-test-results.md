# Checkpoint F — Test Results

**Date:** 2026-11-17

## Laravel

```bash
cd backend
php artisan test --testsuite=Feature --filter=Cms
```

**Result:** PASS — **26 tests**, 196 assertions  
Includes Checkpoint B/C regression, `CmsCheckpointFPublicApisTest` (nav, campaigns, snapshot isolation), publishable gate.

## Storefront

```bash
cd storefront
npx tsc --noEmit -p tsconfig.json
npm test -- --run src/cms
```

**Result:** PASS — TypeScript clean; Vitest **10 tests** (commerce-data, section-utils, PageRenderer).

## Admin

```bash
cd admin
npx tsc -b
npm test -- --run src/features/cms/builder
```

**Result:** PASS — builder allowlist + history tests.

## Manual / browser

Not automated in this checkpoint. Smoke: publish CMS `home` with new section types → `/` PageRenderer; unpublished → Design fallback; publish header menu → primary nav updates.
