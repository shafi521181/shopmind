# Checkpoint F1.3 — POS Browser Acceptance

**Environment:**

- Admin dev server signed in as Demo Admin (Admin role), against the Laravel API and the local dev MySQL database.
- Cursor's embedded browser, emulated at a 1030 × 860 viewport with the sidebar collapsed. A true 1440 px viewport could not be rendered in this webview.

**QA data:**

- Products: "F1.3 QA Counter Mug" (simple, SKU `F13QA-MUG`, ৳450, 12 in stock) and "F1.3 QA Counter Panjabi" (Color × Size variants: Black/M ৳1,850 with 4 in stock, Black/L out of stock, White/M ৳1,950 with 2 in stock).
- Coupon `F13POS10` (10%, `channels: [pos]`).
- Stock was received through the inventory ledger (`receive` movements).
- **Only cash was ever charged.** No electronic paid transaction exists in the dev DB.

Evidence comes from screenshots (`%TEMP%\f13shots\`, outside the repo), DOM state and read-only `php artisan tinker` queries. Each step was checked against server data, not just page loads.

## Steps

| # | Step | Result | Evidence |
|---|------|--------|----------|
| 1 | Open `/commerce/pos/checkout` with no open shift | **PASS**: start-shift panel shown, no terminal | `01b-no-register.jpg` |
| 2 | Create register F13-QA and open a shift with ৳1,000 float | **PASS** | `pos_registers.id=1`, `pos_shifts.id=1` with `opening_float_amount_minor=100000`; audit `pos.register.created`, `pos.shift.opened` |
| 3 | Terminal layout: products left, cart right, about 65/35, independent scrolling, Place order visible | **PASS** | `02-terminal-open.jpg`, `03-terminal-collapsed.jpg`, `06-cart-compact.jpg` |
| 4 | Search by name (debounced, server-side, paginated) | **PASS**: the grid filtered via `GET shifts/1/products?q=…`; the count shows 17 products unfiltered | DOM plus network |
| 5 | Category filter and brand filter | **PASS**: only matching products | DOM |
| 6 | Scan a SKU in search and press Enter | **PASS**: `F13QA-MUG` added one unit, toast "Scanned …", search cleared | DOM |
| 7 | Click a simple product | **PASS**: adds immediately | DOM |
| 8 | Click a product with variants | **PASS**: selector opens, nothing added and nothing pre-selected | `04-variant-picker.jpg` |
| 9 | Unavailable combination | **PASS**: Black · L struck through and "Out of stock", cannot be chosen | `04-variant-picker.jpg` |
| 10 | Quantity above stock in the selector | **PASS**: quantity 12 for Black/M (4 available) shows "Only 4 available"; nothing added | DOM |
| 11 | Add Black/M | **PASS**: line "Color: Black · Size: M", SKU `F13QA-PJ-BLK-M` | `05-cart-two-lines.jpg` |
| 12 | Increase and decrease line quantities | **PASS**: totals re-read from the server each time (4 items = ৳4,600, then Panjabi back to 1) | `06-cart-compact.jpg`; final cart subtotal ৳2,750 |
| 13 | Find and attach a customer | **PASS**: search shows a masked email and phone; attached "Demo C." (`customer_user_id=1`) | DOM plus `pos_carts.id=1` |
| 14 | Apply POS coupon `F13POS10` | **PASS**: discount ৳275 from the server; total ৳2,475 | `pos_carts.id=1`: subtotal 275000, discount 27500, tax 0, total 247500 |
| 15 | Payment methods | **PASS**: Cash active; Card and bKash / Nagad disabled with the reason | `06-cart-compact.jpg` |
| 16 | Cash tender ৳3,000 | **PASS**: "Change: BDT 525.00"; tender chips (Exact / rounded) work | DOM |
| 17 | Place order, then review, then confirm (clicked twice) | **PASS**: one sale, `RCPT-20261118-6YCVCNZB` / `ORD-POS-20261118-31BYOC`; the double-click bug was found here and fixed (see audit B1) | `pos_sales.id=1`; one `payment_attempts` row (cash, succeeded, 247500) |
| 18 | Stock after sale | **PASS**: mug 12 → 10, Black/M 4 → 3, `reserved` 0, via reserve and consume movements | see `checkpoint-f1-3-pos-inventory.md` |
| 19 | Receipt view and print | **PASS**: thermal 80 mm layout; customer shown as initials only; coupon line, tendered and change present | `08-receipt-print.jpg`; terminal reset to an empty cart in `07-receipt.jpg` |
| 20 | Return 1 mug from the Returns page (requires a reason) | **PASS**: eligibility shows 2 returnable; refund ৳405 (৳450 prorated by the 10% coupon); sale `partially_returned`, order `partially_refunded`; mug back to 11 | `pos_returns` PR-GZRNYNIHQW, ledger `return` +1 |

## Additional checks

| Check | Result | Evidence |
|-------|--------|----------|
| Hold cart with label "QA fitting room", list held carts, resume | **PASS** | audit `pos.cart.held`, `pos.cart.resumed` (cart #2) |
| Clear cart requires confirmation | **PASS** | audit `pos.cart.cleared` |
| Hold label cleared on resume | **FAIL, then fixed**: cart #2 still shows `hold_label = "QA fitting room"` from the pre-fix resume. Fixed in `PosCartService::resume()`, with a feature-test assertion | `pos_carts.id=2` |
| Status badge text | **FAIL, then fixed**: "Partially_returned" now shows as "partially returned" | `StatusBadge.tsx` |
| Shift close | **PASS**: expected ৳1,000 + ৳2,475 − ৳405 = ৳3,070; counted ৳3,070; variance 0 | `pos_shifts.id=1` (`meta.cash_sales_amount_minor=247500`, `cash_refunds_amount_minor=40500`), audit `pos.shift.closed` |
| Card checkout via the API with the browser session (CSRF + Sanctum) | **PASS**: `422 payment_method_unavailable`, no records | `payment_attempts` holds only the cash row |
| bKash/Nagad checkout via the API | **PASS**: `422 payment_method_unavailable`, no records | same |
| Tampered `expected_total_amount_minor` | **PASS**: `409 pos_total_changed`, no records | same |
| 860 px-tall viewport | **FAIL, then fixed**: Place order was off-screen and lines were squeezed; layout reworked | `06-cart-compact.jpg` (after) |

## Not exercised in the browser

These are covered by feature tests instead:

- The manager discount (`test_discounts_pos_coupon_manual_discount_rbac_and_cap`).
- The Support-role denials (`test_customers_and_support_rbac_on_pos_endpoints`).
- The same-price exchange API.

## Dev data left in place (cash only)

- Register F13-QA; shift 1, closed.
- Cart 1 (paid) and cart 2 (open, empty).
- Sale 1 / order 1, and return PR-GZRNYNIHQW.
- QA products and coupon `F13POS10`.

These are real cash QA records, not electronic payments. Remove them before any production data import.
