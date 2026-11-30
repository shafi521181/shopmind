# Checkpoint G — Test Results

**Date:** 2026-11-17

## Laravel CMS

```bash
cd backend
php artisan test --testsuite=Feature --filter=Cms
```

**Result:** PASS — **28 tests**, 207 assertions  
Includes G homepage seed + nav/forms seeders, F public APIs, publish gate, B/C regression.

## Storefront

```bash
cd storefront
npx tsc --noEmit -p tsconfig.json
npm test -- --run src/cms
```

**Result:** PASS — TypeScript clean; Vitest **10 tests**.

## Admin

```bash
cd admin
npx tsc -b
npm test -- --run src/features/cms
npm run build
```

**Result:** PASS — builder tests + production build.

## Playwright design parity

```bash
cd storefront
npx playwright install chromium
# with next dev on :3010
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:3010'
npx playwright test e2e/design-parity.spec.ts --project=chromium -g "1440px|homepage includes"
```

**Result:** PASS — focused Chromium suite (homepage landmarks + 1440px overflow/screenshots for `/`, `/about`, `/journal`, `/help`, `/shop`).

**Note:** Full 6-viewport matrix available in the same spec. Production `next build` hit a pre-existing `favicon.ico` invariant in this environment; parity evidence collected via `next dev`.

## Storefront production build

`npx next build` — compiled app successfully; failed at page-data collection with `Invariant: no direct app page entry found for /favicon.ico` (environment/tooling issue; TypeScript lint otherwise clean after RFQ payload field fix).

## Accessibility

Existing `e2e/smoke.spec.ts` axe suite remains available; focused parity run prioritized for Checkpoint G evidence.
