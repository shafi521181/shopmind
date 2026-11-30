# COM-1.1 final report

Checkpoint date: 2026-11-20. Stabilization only. AI-1 was not started. Nothing was deployed or committed. The database was not reset.

## 1. Baseline

PASS. API `127.0.0.1:8001` health 200, MySQL 8.4.3, storefront `:3000` 200, admin `:5174` 200, no pending migrations, database queue/cache/session, storage writable, `Env::disablePutenv()` still first in `backend/bootstrap/app.php`. Details: `com-1-1-baseline.md`.

## 2. Laravel

PASS. 217 tests, 2258 assertions, 0 failures, 0 skipped, 40.89s. Log: `backend/storage/logs/com11-phpunit-final.xml`.

## 3. Storefront

PASS. TypeScript 0, Vitest 123 passed, ESLint 0 errors and 3 warnings, production build exit 0.

## 4. Admin

PASS. TypeScript/Vite production build exit 0. ESLint 0 errors and 2 pre-existing fast-refresh warnings. Vitest after the display-only search change: 33 files, 129 tests passed.

## 5. Hydration cause

The Next.js issues badge in this IDE browser is `data-cursor-ref` injected before hydration. The first overlay diff was that attribute versus “Skip to content”.

## 6. Hydration resolution

No application change and no suppression. A clean browser without the IDE attribute was NOT TESTED.

## 7. Concurrent allocation

PASS. 6/6 trials: one allocation, the other request `nothing_to_allocate`. No double stock movement.

## 8. Duplicate dispatch

PASS. 4/4 trials: second dispatch is idempotent, one tracking event, one consume.

## 9. Duplicate COD collection

PASS. 4/4 trials: one `ok`, one `duplicate_collection`. Amount collected equals amount due. These collections are simulated.

## 10. Inventory

PASS for the equation. No negative balances. Variant 17 active reservations (quantity 3) match reserved 3. Browser dispatch wrote one consume of -2 (`mov-consume-dispatch-6-38`), on-hand 7 to 5. Other reservations were left in place. `ORD-20261120-KMWR1EMU` remains an unrepaired paid-without-collection row.

## 11. COD and remittance

PASS. Delivery did not pay the browser order. Collection `TEST-COURIER-COM11` marked courier collection only. Collection 36 has no remittance. Concurrent duplicate remittance returns `duplicate_remittance`. Reversal after remittance is `422 collection_remitted` in PHPUnit. Race remittances are simulated and are not merchant cash.

## 12. Authentication

PASS for the SF-2.1 rules covered by the full suite. Live guest-tracking rate limit was NOT TESTED this session. The one-cookie limitation remains.

## 13. Browser purchase to delivery

PASS for `ORD-20261120-H5XTSFNV`: cart, coupon, COD, confirm, allocate, pick, pack, dispatch, delivery, simulated collection, return requested, no refund, no restock. Guest tracking of this customer-owned order was NOT TESTED.

## 14. Mobile

PASS at 390px for the admin order page (Delivered, Paid, Fulfilled, stacked cards). Storefront shop at 390 rendered the menu, grid, and pagination in the accessibility tree.

## 15. Performance

Public in-process p50/p95: health 67.1/78.2 ms, catalog 101.2/111.5 ms, product 113.4/136.6 ms, cart 101.8/123.2 ms, 20/20 HTTP 200. Authenticated latency samples were NOT TESTED. No improvement is claimed versus P1.

## 16. Bugs fixed

- Duplicate remittance could create two headers for one collection. `backend/app/Services/Payments/CodService.php` now rejects that with `duplicate_remittance`. Test: `backend/tests/Feature/Api/V1/Payments/PaymentCodShippingReturnTest.php`. Concurrent proof: scenario R, 4/4.
- Admin ESLint `react-hooks/set-state-in-effect` in `admin/src/features/catalog/product-editor/AdvancedSection.tsx`. Visible matches are derived instead of cleared inside the effect. ESLint is 0 errors after the change. The production build includes it.

Thirty `COM11 Race%` products created by the race harness were moved from `published` to `draft` so they no longer lead the shop. They were not deleted.

## 17. Remaining issues

- `ORD-20261120-KMWR1EMU` paid without a COD collection.
- Simulated `TEST-COURIER-COM11` collections and four race remittances exist and must stay out of live finance totals.
- IDE hydration badge. Clean browser not run.
- Shared staff/customer session cookie.
- Authenticated endpoint latency not sampled.
- Guest tracking rate limit not burned live.
- PHPStan and Pint not run.
- Package bins, dimensions, live courier, Redis, and online gateways are still absent.

## 18. Blocker register

`docs/qa/com-1-1-production-blockers.md`.

## 19. Acceptance

COM-1.1 is accepted as a stabilization checkpoint. Commerce behavior that was executed (suite, concurrency, and the browser order) passed. Items marked NOT TESTED above are not counted as passes.

## 20. AI-1 readiness

AI-1 may start. It does not depend on payment gateways, and this checkpoint did not leave a failing suite or a broken fulfillment path. A public launch is not approved. COD-only operation still needs an explicit business decision, exclusion of simulated courier rows from finance reports, and a decision on `ORD-20261120-KMWR1EMU`.
