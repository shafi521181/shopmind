# COM-2B regression

Clean process env (no isolated `DB_*` / port overrides). Counts are newly executed, not baseline copies.

## Laravel

| Suite | Result |
| --- | --- |
| `php artisan test` | **286 passed**, **1 skipped**, **3200 assertions**, exit **0** |

## Storefront

| Suite | Result |
| --- | --- |
| Typecheck | exit 0 |
| ESLint | exit 0 (4 warnings, 0 errors) |
| Vitest | **142 passed** (38 files), exit 0 |
| `npm run build` | First attempt failed on `next/font` Google loader null read (environment). Cleared `.next` and retried → exit **0** |

## Admin

| Suite | Result |
| --- | --- |
| `tsc -b` | exit 0 (no separate `typecheck` npm script) |
| ESLint | exit 0 (2 warnings, 0 errors) |
| Vitest | **131 passed** (34 files), exit 0 |
| `npm run build` | exit **0** |

## Code touched by COM-2B

- `storefront/src/features/auth/components/SignInDesignView.tsx`
- `storefront/src/providers/LiveCartProvider.tsx`
- `storefront/src/features/pdp/components/PurchasePanel.tsx`
