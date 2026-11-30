# Checkpoint F1.3 — Existing POS Audit

**Date:** 2026-11-19
**Scope:** The POS as it stood before F1.3: the Admin cashier screen, the `staff/pos` API, cart, checkout, payments, inventory, returns, receipts and shift close.

> **Source note:** the repository has no commits yet, so there is no git baseline for the pre-F1.3 code. The defects below come from the audit done at the start of F1.3. Missing capabilities are confirmed by what F1.3 had to add: the additive migration `2026_11_19_100000_add_f1_3_pos_terminal_fields` and the new endpoints.
>
> The user-supplied reference screenshot was **not** available in the repository or the conversation, so it was not inspected. The layout follows the brief's written description and uses the existing M2 Admin design system (no orange scheme or reference branding).

## What already worked, and was preserved

- Registers, shifts (`pos_shifts`), carts, sales, receipts, returns and offline sync under `/api/v1/staff/pos`, with RBAC through the `staff:pos.operate` / `staff:pos.manage` middleware.
- Checkout creates a real `orders` row (`channel = pos`), order items and a `payment_attempts` row (`provider = pos_register`).
  - Stock moves through the shared `ReservationService`: reserve, then convert to fulfillment (a `consume` movement). There is no separate POS stock ledger.
- Offline sync (`PosOfflineSyncService`) revalidates inventory and payment, and rejects with a reason instead of silently applying.
- M7/M8 fixes: server pagination on shifts and sales, the receipt modal, the structured return payload (`pos_shift_id`, `type`, `lines`) and receipt lookup.

## Defects

| # | Area | Defect | Severity | F1.3 fix |
|---|------|--------|----------|----------|
| D1 | Checkout totals | `PosSaleService::checkout` called the cart `recalculate()` but **discarded its result**, so the order was written from the stale cart totals loaded before revalidation. A price change or an expired promotion between scan and charge could be charged at the old amount. | High | Checkout now uses the recalculated, locked cart (`$locked = $this->carts->recalculate($locked, strict: true)`). It also compares the result against the client's `expected_total_amount_minor` and returns `409 pos_total_changed` when they differ. |
| D2 | Payments | There was no server-side list of settleable methods. Nothing stopped a non-cash method from being recorded as a succeeded `pos_register` attempt, even though there is no card terminal or wallet confirmation integration. | High | New `PosSaleService::SETTLEABLE_METHODS = ['cash']` plus the `shopmind.pos.payment_methods` config. Card and bKash/Nagad return `422 payment_method_unavailable` before any record is written. |
| D3 | Returns | Sales did not track refunded money (no `refunded_amount_minor`) and returns did not record a refund method. There was no eligibility endpoint showing sold, returned and returnable quantities, and no discount-aware refund proration. | High | `PosReturnService` was rewritten. Quantities are now capped by sold minus already returned under a sale row lock. Refunds are prorated by `total / subtotal`; the final return settles the rounding residue, and refunds are capped at the amount paid. A reason is required, and refunds are cash-only. |
| D4 | Returns RBAC | `POST sales/{sale}/returns` was available at `pos.operate`, so any cashier (including Support) could refund money. | Medium | Moved to `pos.manage`. |
| D5 | Product discovery | Only exact SKU/barcode lookup existed: no searchable, filterable, paginated product grid. | Medium | `PosCatalogService` plus `GET shifts/{shift}/products` (search, category and brand filters, page size capped at 48, register-warehouse stock). |
| D6 | Variants | There was no variant selector. A cashier needed the exact variant SKU. | Medium | `GET shifts/{shift}/products/{product}` exposes axes and combinations, plus `VariantPickerModal`. Nothing is auto-selected, and out-of-stock combinations are blocked. |
| D7 | Cart editing | There was no way to change a line quantity, remove a line, clear the cart or void it. | Medium | Endpoints `PATCH`/`DELETE lines/{line}`, `DELETE lines` and `DELETE carts/{cart}`. Every change recalculates on the server and checks stock. |
| D8 | Customer | POS carts and sales had no customer link. | Medium | `customer_user_id` on carts and sales, `GET customers` (masked), `PUT carts/{cart}/customer`. Walk-in is the default. |
| D9 | Discounts | There were no POS coupons or manager discounts. Coupons had no channel scoping, so any web coupon would have been valid at the counter once coupons were wired in. | Medium | `PromotionEngine` gains a channel context and the coupon `eligibility.channels` list (no list means web-only). Manager discounts are fixed or percent, need `pos.manage` and a reason, are capped by `POS_MAX_MANUAL_DISCOUNT_BPS` and are audited. |
| D10 | Hold/resume | There was no backend hold/resume support. | Low | `held_at`, `hold_label` and `pos_register_id` on carts, plus the `hold`, `resume` and `held-carts` endpoints. |
| D11 | Shift close | Expected cash had to account for returns. | Medium | `closeShift` sums cash sales in every post-sale status (`completed`, `partially_returned`, `returned`, `exchanged`) and subtracts cash refunds from `pos_returns`. |
| D12 | Cashier UI | `PosCheckoutPage` was a form-style screen: a SKU field, an itemised table and a payment select. There was no two-column terminal, product grid, persistent cart or keyboard flow. | Medium | New `features/pos/terminal/*` (see `checkpoint-f1-3-pos-ux.md`). `PosCheckoutPage` is now an alias of `PosTerminalPage`, so the route is unchanged. |

## Defects found during F1.3 browser acceptance (fixed)

| # | Defect | Fix |
|---|--------|-----|
| B1 | Double-clicking the review dialog's "Confirm Cash …" button sent **two** checkout requests. The server's idempotency key prevented a duplicate order, but the second request was wasted. | `inFlight` ref guard in `PosTerminalPage.placeOrder`. The Vitest case clicks twice and asserts one call; it fails without the guard. |
| B2 | Status badges showed raw values such as `Partially_returned`. | `StatusBadge` replaces underscores. `partially_returned` and `held` map to the warning tone. |
| B3 | `resume()` left the old `hold_label` on the reopened cart. | Cleared on resume; the audit event records the before and after state. Feature-test assertion added. Dev cart #2 still shows the stale label `QA fitting room` because it was resumed before the fix. |
| B4 | At an 860 px-tall viewport the Place order button was pushed off screen, and cart lines were squeezed to about 51 px. | The grid height is now `calc(100vh - 15rem)`. The cart panel was restructured: lines and discounts scroll; totals, payment and Place order form a fixed footer. |

## Untouched by design

- `PosOfflineSyncService`: it already revalidates and rejects. Its checkout call now inherits the D1 and D2 fixes.
- Order, inventory and payment core services: POS reuses them; no forks were made.
