# Checkpoint F1.3 — Final Report: POS Redesign & Retail Sales Workflow

**Date:** 2026-11-19
**Deploy performed:** No. **Commits:** none (not requested). **`migrate:fresh`:** not run. One additive migration was applied.
**Reference screenshot:** not available in the repository or the conversation, so **not inspected**. The layout follows the brief's written description in the existing M2 Admin design system. No reference branding or orange scheme was used.

Detail lives in the companion docs:

- `checkpoint-f1-3-pos-audit.md`
- `checkpoint-f1-3-pos-ux.md`
- `checkpoint-f1-3-pos-workflow.md`
- `checkpoint-f1-3-pos-payments.md`
- `checkpoint-f1-3-pos-inventory.md`
- `checkpoint-f1-3-pos-browser-tests.md`

## 1. Existing POS defects

See `checkpoint-f1-3-pos-audit.md`. The main ones:

- **D1:** checkout discarded the `recalculate()` result and charged stale totals.
- **D2:** there was no server-side allow-list of settleable payment methods.
- **D3:** returns didn't track refunded money and had no eligibility check or proration.
- **D4:** returns were open to `pos.operate`.
- **D5–D12:** missing product search and grid, variant selector, line editing, customer link, POS coupons and manager discounts (and coupons had no channel scope), and hold/resume. Shift close also needed to account for refunds. The cashier screen was form-style.

Four more defects were found during browser QA and fixed: a double-submit, raw status labels, a stale hold label after resume, and the layout at 860 px height.

## 2. Files changed

**Backend**

- `database/migrations/2026_11_19_100000_add_f1_3_pos_terminal_fields.php` (new, additive). It adds to:
  - carts: customer, coupon, manual discount, discount split, `held_at`, `hold_label`, register;
  - sales: customer, `refunded_amount_minor`;
  - returns: `refund_method`.
- `config/shopmind.php`: `pos.max_manual_discount_bps`, `pos.search_per_page`, `pos.payment_methods`.
- `app/Services/Pos/PosCartService.php` (rewritten): lines, quantity, clear, customer, coupon, manual discount, hold, resume, void, strict recalculation.
- `app/Services/Pos/PosSaleService.php` (rewritten): payment gate, strict revalidation, expected-total check, idempotency, receipt snapshot.
- `app/Services/Pos/PosReturnService.php` (rewritten): eligibility, cumulative cap, proration, cash-only refunds, ledger, order sync.
- `app/Services/Pos/PosCatalogService.php` (new): search, filters, variant detail, register stock.
- `app/Services/Pos/PosPresenter.php` (new): masked customer and cart JSON.
- `app/Services/Pos/PosReceiptBuilder.php` (new).
- `app/Services/Pos/PosRegisterService.php`: shift-close expected cash includes refunds.
- `app/Services/Promotions/PromotionEngine.php`: `channel` context and coupon `eligibility.channels`.
- `app/Services/Promotions/CouponAdminService.php` and `app/Http/Controllers/Api/V1/Promotions/PromotionController.php`: coupon channels.
- `app/Http/Controllers/Api/V1/Pos/PosCartController.php`, `PosSaleController.php`, `PosRegisterController.php` (`listSales` filters).
- `app/Models/PosCart.php`, `app/Models/PosSale.php`.
- `routes/api.php`: new POS endpoints; returns moved to `pos.manage`.
- `tests/Feature/Api/V1/Pos/F1_3PosTerminalTest.php` (new, 11 tests).

**Admin**

- `src/services/pos.ts`: typed POS API.
- `src/features/pos/terminal/` (all new):
  - `PosTerminalPage.tsx`, `ProductBrowser.tsx`, `VariantPickerModal.tsx`, `CartLineRow.tsx`, `CustomerPicker.tsx`, `DiscountPanel.tsx`;
  - `ReceiptView.tsx`, `printReceipt.ts`, `posUtils.ts`;
  - `posTerminal.test.tsx`.
- `src/features/pos/PosPages.tsx`: `PosCheckoutPage` now aliases the terminal; Returns page rewritten with eligibility, caps and confirmation.
- `src/features/pos/PosReturnsPage.test.tsx` (new).
- `src/components/commerce/StatusBadge.tsx`: underscores formatted; `partially_returned` and `held` use the warning tone.
- `src/features/growth/components/CouponForm.tsx`: Web/POS channel checkboxes.
- `src/index.css`: receipt and print rules.

**Docs**

- The 7 `docs/admin/checkpoint-f1-3-pos-*.md` files.
- `docs/architecture/phase-21-b2b-quotation-pos.md`: endpoint table.
- `backend/docs/b2b-pos-configuration.md`: new config and hard rules.
- `docs/admin/checkpoint-m8-route-coverage.md`: checkout alias note.

## 3. Search

- Server-side `GET shifts/{shift}/products` searches name, SKU, barcode, brand and category, with category and brand filters.
- Paginated at 24 per page (the API caps at 48). The full catalog is never fetched.
- Typing is debounced by 300 ms, and the previous request is aborted.
- Enter does an exact scan by SKU or barcode.
- Loading, empty and error (with Retry) states are handled.

## 4. Grid

- Cards show the image or placeholder, name, brand or SKU, price or price range, a stock badge, and a variant-count pill. Out-of-stock cards are disabled.
- The product grid scrolls independently of the cart.

## 5. Variants

- A product with variants always opens `VariantPickerModal`, which shows axis chips, combinations with SKU, price and stock, and a stock-capped quantity.
- Nothing is pre-selected or auto-added.
- Unavailable combinations are blocked in the UI and rejected on the server (`insufficient_stock`, `variant_unavailable`).

## 6. Cart

- Add, scan (merges into an existing line), +/−, set quantity (1–9999, stock-checked), remove, clear (with a confirm dialog and audit) and void.
- Persisted server-side; the active shift and cart ids are kept in `localStorage`.
- Every change recalculates from the live catalog. Totals shown are always the server's. Checkout re-validates strictly and rejects a changed total (`409`).

## 7. Customer

- Walk-in is the default.
- Search needs at least 2 characters and returns at most 8 active customers, with masked email and phone. The receipt shows initials only.
- Attach and detach are supported. All POS endpoints are RBAC-protected.
- Minimal customer creation is **not** offered; see Limitations.

## 8. Discount and tax

- **POS coupons:** channel-scoped (`channels: [pos]`; unscoped means web-only), validated by `PromotionEngine` server-side.
- **Manager discounts:** fixed or percent, reason required, `pos.manage` only (`403` otherwise), capped at 20% by default, audited.
- There is no unit-price override.
- Tax comes from the shared `tax_rate_bps` config (0 today; not hardcoded).
- Amounts display in BDT (`BDT 2,475.00`).

## 9. Payments

- **Cash only.** Card and bKash/Nagad are shown disabled with the reason, and rejected server-side (`422`) before any write.
- No split tender.
- Tender and change are validated server-side.
- Evidence: the dev DB holds exactly one `pos_register` payment attempt (cash, ৳2,475). See `checkpoint-f1-3-pos-payments.md`.

## 10. Order placement

One transaction does all of the following, and any error rolls everything back:

1. Lock the cart.
2. Strict recalculation.
3. Stock check.
4. Expected-total check.
5. Create the order, items, reservation and consume, coupon redemption, payment attempt (cash, succeeded), receipt snapshot and sale.
6. Mark the cart paid.
7. Record the timeline and the audit event `pos.sale.completed`.

Replays with the same idempotency key return the same sale. A key reused on another cart returns `409`. The client guards against double-click.

## 11. Inventory

- The register warehouse is the stock authority.
- `ReservationService` runs reserve then consume at checkout. `MovementLedger` writes `return` movements on refund. All movements are idempotency-keyed.
- Dev ledger evidence: mug 12 → 10 → 11, Black/M 4 → 3, `reserved` 0.

## 12. Receipt

- Immutable snapshot (`receipt_payload`) in an 80 mm thermal-friendly view.
- Print isolates the receipt.
- Contents: store, receipt and order numbers, Dhaka time, register, cashier and customer initials, lines with variant and SKU, discounts, tax, total, method, PAID status, tendered and change. There is no email, phone or address.

## 13. Hold and resume

Backend-supported:

- Hold a non-empty cart with a label.
- List the held carts per register.
- Resume on the same register into the current shift; prices and promotions are recalculated and the label is cleared.
- Discard (void).
- Every step is audited.

Held carts do **not** reserve stock.

## 14. Returns

- `pos.manage` only, and a reason is required.
- The eligibility endpoint drives the UI. Quantities default to 0 and are capped at the returnable amount, with a confirmation step.
- The server caps returns cumulatively under a sale lock and prorates the refund for discounts. The final return settles the remainder. Refunds are cash only; other methods return `refund_method_unavailable` (no fake refunds).
- The ledger restocks, the sale and order statuses are synced, and `pos.return.processed` is audited.
- Exchanges are API-only and same-price.

## 15. Browser acceptance

**20 of 20 steps passed** against the dev API with real records. The extra checks also passed:

- hold, resume and clear;
- shift close, with variance 0 (expected = counted = ৳3,070);
- card and wallet `422` and tamper `409` via the API with the session, leaving no records.

Four defects found during QA were fixed: the double-submit, the status label, the hold label and the 860 px layout. Screenshots are in `%TEMP%\f13shots\`. See `checkpoint-f1-3-pos-browser-tests.md`.

## 16. Automated tests (re-run 2026-11-19 after the final changes)

| Check | Command | Result |
|-------|---------|--------|
| Laravel, full suite | `php artisan test` | **193 passed** (1,992 assertions) |
| Laravel, POS | `php artisan test --filter=Pos` | **17 passed** (348 assertions) |
| Admin Vitest | `npx vitest run` | **31 files / 73 tests passed** (POS: 3 files / 8 tests) |
| Admin TypeScript | `npx tsc -b --noEmit` | exit 0 |
| Admin ESLint | `npx eslint .` | 0 errors; 2 warnings already present before F1.3 (`AuthContext`, `UiContext` react-refresh) |
| Admin build | `npm run build` | success |
| Storefront Vitest | `npx vitest run` | **28 files / 73 tests passed** |

## 17. Limitations

1. **Card and bKash/Nagad are disabled.** There is no verified in-store integration, and split tender is not supported.
2. **No customer creation at the counter.** Accounts need an email and password and come from storefront registration.
3. **Held carts don't reserve stock.** Availability is rechecked on resume and at checkout.
4. **Open carts are not voided at shift close.** They become inert `open` rows (dev cart #2).
5. **`shopmind.pos.enabled`-style kill switch is not enforced.** POS availability is controlled by RBAC only.
6. **POS campaign discounts are not recorded through `PromotionReversalService::recordApplication`.** Coupon redemptions are recorded.
7. **Exchanges are API-only and same-price.** The Admin Returns page offers returns only.
8. **Coupon apply and remove on POS carts are not audited.** Manual discounts, hold, resume, clear, void, sale and return are audited.
9. **Replaying a paid cart's checkout returns `201`** with the same sale, rather than `200`.
10. **Receipt line names repeat the variant.** The snapshot name ("Panjabi — Black / M") and the variant label both appear.
11. **The presenter runs per-line lookups (N+1).** This is fine at counter cart sizes but worth eager-loading later.
12. **Screenshots were captured at an emulated 1030 px width.** The webview cannot render 1440 px, and the reference screenshot was unavailable.
13. **Dev cart #2 still shows `hold_label = "QA fitting room"`.** It was resumed before the fix; new resumes clear the label.
14. **`backend/docs/openapi-b2b-pos.yaml` was not extended** with the F1.3 endpoints. The endpoint table is in `docs/architecture/phase-21-b2b-quotation-pos.md`.
15. **The Checkpoint F1 documentation set is still outstanding:** the 8 `checkpoint-f1-*.md` files and the 15-point F1 report.

**F1.3 stops here.** Nothing was deployed or committed.
