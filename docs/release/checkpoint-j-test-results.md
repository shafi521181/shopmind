# Checkpoint J — Test Results

**Runtime:** Isolated production storefront `npx next start --port 3011`  
**Date:** 2026-11-17  
**Deploy:** Not performed

## Builds

| Command | Exit | Evidence |
|---------|------|----------|
| `npx next build` (storefront, after a11y fixes) | **0** | `_j-build-storefront-3.txt` |
| `npm run build` (admin) | **0** | `_j-build-admin.txt` |

## Unit / Feature

| Suite | Command | Result |
|-------|---------|--------|
| Storefront Vitest | `npm test -- --run` | **64 passed** / EXIT 0 |
| Admin Vitest | `npm test -- --run` | **21 passed** / EXIT 0 |
| Laravel CMS | `php artisan test --filter=Cms` | **28 passed** / EXIT 0 |
| Laravel commerce filter | `php artisan test --filter="Phase28\|Checkout\|Cart\|Payment\|Order\|Phase29Security\|Ai"` | **64 passed** / EXIT 0 |
| Security | `php artisan test --filter=Phase29SecurityHardeningTest` | **6 passed** / EXIT 0 |
| API V1 Feature (extra) | `php artisan test Tests/Feature/Api/V1` | **103 passed** / EXIT 0 |

## Playwright (chromium, `:3011`, `PLAYWRIGHT_REUSE=1`)

| Suite | Command / notes | Result |
|-------|-----------------|--------|
| Accessibility axe | `e2e/accessibility.spec.ts --workers=1` | **13/13 PASS** EXIT 0 |
| Smoke (+ axe extras) | `e2e/smoke.spec.ts --workers=1` | **16/16 PASS** EXIT 0 |
| Responsive 18×6 | `e2e/responsive-matrix.spec.ts --workers=1` | **108/108 PASS** EXIT 0 |
| Responsive (workers=2 first pass) | timeouts on 5 cases under load | Retried **5/5 PASS**; treat flake as load, not layout defect |

## Live axe diagnose (serious/critical)

Routes including former failures (`/categories/electronics`, PDP, `/cart`, `/checkout`, `/help`, `/deals`, …): **0** serious/critical groups.

## Notes

- Prefer `--workers=1` for axe/responsive on this Windows host to avoid screenshot/timeout flakes.  
- No axe rules disabled. No assertions weakened.
