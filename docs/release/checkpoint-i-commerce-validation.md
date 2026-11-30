# Checkpoint I — Commerce Validation

## Commands

```text
cd backend
php artisan test --filter="Phase28|Checkout|Cart|Payment|Order|Phase29Security|Ai"
# EXIT=0 — 64 tests, 451 assertions (this filter set)

php artisan test --filter=Phase29SecurityHardeningTest
# EXIT=0 — 6 tests
```

## Journey coverage (sandbox)

Guest/auth checkout, inventory locks, COD, sandbox webhooks, idempotency — **PASS** via Feature tests.

## UI

Production `:3011` smoke: `/cart`, `/checkout`, `/orders/confirmation`, `/orders/track` all **200**.

## Not claimed

- Live PSP success paths (no payment provider credentials in backend `.env`)
- Browser-driven full checkout click-path against real sandbox PSP UI
