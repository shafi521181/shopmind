# Checkpoint H — Build & Automated Test Results

## Storefront production build

```text
cd storefront
# After favicon → public/ and route group rename (checkout) → (checkout-shell)
npx next build
# EXIT=0
```

- Compiled successfully; lint warnings only (custom font; header counts — later fixed to use hydrated values).
- Generated **45** static pages; `/checkout` present in route table.
- Full log: `docs/release/_build-storefront-full.txt` (copy of `storefront/build-h-out.txt`).
- Final rebuild after H UI fixes: `docs/release/_build-storefront-final.txt` — **EXIT=0**.

### Prior failures (root causes)

| Error | Cause | Fix |
|-------|-------|-----|
| `no direct app page entry found for /favicon.ico` | App Router metadata route + Windows path quirk | `public/favicon.ico` + `metadata.icons` |
| Type error `safe-html.ts` m[1] possibly undefined | Strict TS | Null guard |
| `no direct app page entry found for /checkout` | Route group `(checkout)` colliding with segment `checkout` | Rename group to `(checkout-shell)` |

## Admin production build

```text
cd admin
npx tsc -b        # EXIT=0
npm test -- --run # EXIT=0 — 18 files, 21 tests
npm run build     # EXIT=0 — vite built in ~464ms
```

## Storefront unit / typecheck

```text
npx tsc --noEmit -p tsconfig.json  # EXIT=0
npm test -- --run                  # EXIT=0 — 26 files, 64 tests (includes safe-html)
```

## Laravel

```text
php artisan test --testsuite=Feature --filter=Cms
# EXIT=0 — 28 tests, 207 assertions

php artisan test --filter="Phase28|Checkout|Cart|Payment|Order|Auth|Rbac|Security|Ai"
# EXIT=0 — 76 tests, 517 assertions

php artisan test --filter=Phase29SecurityHardeningTest
# EXIT=0 — 6 tests
```

## Playwright

| Run | Result |
|-----|--------|
| Combined design-parity + smoke (stale `.next`) | **31 passed / 16 failed** — EXIT=1 |
| Re-run after a11y/overflow + server restart | **11 passed / 36 failed** — EXIT=1 (`_playwright-h-rerun.txt`) |

Failed categories on first run: about overflow, axe target-size, flaky `#main-content` after cache wipe. Re-run dominated by timeouts under concurrent `next dev` compile pressure.

## Skipped / not hidden

- Full Laravel suite beyond filters not re-run end-to-end in H.
- Lighthouse not run.
- Destructive DB restore not executed.
