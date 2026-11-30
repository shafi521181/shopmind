# Checkpoint H — Commerce E2E

**Environment:** Laravel Feature tests (sandbox providers). **No real financial transactions.**

## Command

```text
cd backend
php artisan test --filter="Phase28|Checkout|Cart|Payment|Order|Auth|Rbac|Security|Ai"
# EXIT=0 — 76 tests, 517 assertions (filter set; includes CMS/security overlap)
```

## Journey coverage

| Step | Result |
|------|--------|
| Browse → cart (guest token) | Pass (`Phase28ContractTest`, integration flows) |
| Guest checkout → payment pending | Pass |
| Authenticated checkout → order show | Pass |
| Inventory conflict / oversell prevention | Pass (row locks + reservation tests) |
| Cancellation releases reservation | Pass |
| COD collection vs delivery independence | Pass |
| Online initiate sandbox-labeled | Pass |
| Sandbox webhook idempotent + signature reject | Pass |
| Card data sanitized | Pass |
| Return/refund COD flow | Pass |
| Duplicate submission / idempotency key uniqueness | Pass (schema + checkout) |
| Coupon / shipping | Serviceability + shipping fictional labels tested; live carrier rates **not** claimed |
| Admin payment status not inferred from frontend | Pass |

## UI journey

Storefront `/cart` → `/checkout` → `/orders/confirmation` → `/orders/track` routes load with DesignViews backed by DOMAIN services. Full browser payment click-path against live PSP **not executed** (credentials gated).

## Gaps (honest)

- Live SSLCommerz / bKash not configured → cannot claim production payment success.
- Storefront hybrid mode may still use fixtures when not in `live` integration mode.
