# Checkpoint D — Test Results

**Date:** 2026-11-17

## Storefront

```
npx vitest run src/cms src/services/cms-page.test.ts
→ Test Files  3 passed (3)
→ Tests       10 passed (10)
Exit code: 0
```

Coverage:

- Section ordering / enable / device visibility (`section-utils.test.ts`)
- PageRenderer content binding + preview unsupported handling (`PageRenderer.test.tsx`)
- Published resolve + API failure → fixture fallback (`cms-page.test.ts`)
- SEO noindex helper

```
npx tsc --noEmit
→ Exit code: 0
```

## Backend regression

```
php artisan test --filter=Cms
→ Tests: 21 passed (177 assertions)
Exit code: 0
```

## Not executed in this checkpoint

- Full Playwright e2e visual matrix at 1440/1280/1024/768/390/360
- Pixel screenshot diff vs Design PNGs
- `npm run build` / `npm run lint` full suite (typecheck + targeted vitest executed)

## Manual publish note

Checkpoint C drafts (`about`, `journal`, `help`) remain unpublished by design. Public routes therefore use DesignView fallback until an Admin publishes them.
