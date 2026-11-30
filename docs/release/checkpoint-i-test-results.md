# Checkpoint I — Test Results (exact commands)

## Storefront production builds

```text
npx next build
# _i-build-storefront.txt EXIT=0
# _i-build-storefront-2.txt EXIT=0
# _i-build-storefront-3.txt BUILD=0
```

## Admin

```text
cd admin && npm run build   # ADMIN_BUILD=0 (661.86 kB JS warning retained)
cd admin && npm test -- --run  # 18 files, 21 tests, EXIT=0
```

## Storefront unit

```text
cd storefront && npm test -- --run  # 26 files, 64 tests, EXIT=0
npx tsc --noEmit -p tsconfig.json   # TSC_EXIT=0
```

## Laravel

```text
php artisan test --testsuite=Feature --filter=Cms
# 28 passed (207 assertions) EXIT=0

php artisan test --filter="Phase28|Checkout|Cart|Payment|Order|Phase29Security|Ai"
# 64 passed (451 assertions) EXIT=0

php artisan test --filter=Phase29SecurityHardeningTest
# 6 passed EXIT=0
```

## Playwright (chromium, baseURL :3011, REUSE=1)

| Run | Command focus | Result |
|-----|---------------|--------|
| I-1 | smoke + a11y + matrix + design-parity | 94 passed / failures (overflow+a11y) EXIT=1 |
| I-2 | smoke + a11y + matrix | **116 passed / 21 failed** EXIT=1 — **matrix 108/108 PASS**; failures axe-only |
| I-3 | axe only | 21 failed EXIT=1 (`_i-playwright-axe.txt`) |

## HTTP smoke (:3011)

23/23 listed critical routes **HTTP 200** including previously failing brands/PDP/confirmation/sitemap.
