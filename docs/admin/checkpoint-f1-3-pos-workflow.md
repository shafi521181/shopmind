# Checkpoint F1.3 — POS Retail Sales Workflow

All rules are enforced in Laravel services (`app/Services/Pos/*`). The Admin terminal only displays server state. All money is in integer minor units (৳1 = 100).

## 1. Shift

- The cashier picks a register and opens a shift with an opening float (`POST registers/{register}/shifts`).
- The register's `warehouse_id` is the stock authority for every lookup, add and sale on that shift.

## 2. Cart

| Action | Endpoint | Server rule |
|--------|----------|-------------|
| Open | `POST shifts/{shift}/carts` | Shift must be open |
| Search / browse | `GET shifts/{shift}/products` | Published and active products only. Stock comes from the register warehouse. Paginated, `per_page` ≤ 48. |
| Variant detail | `GET shifts/{shift}/products/{product}` | Axes plus combinations (SKU, price, stock) |
| Scan | `POST carts/{cart}/lines` `{sku}` | Exact SKU or barcode; unknown code returns `404 sku_not_found` |
| Add variant | `POST carts/{cart}/lines` `{product_variant_id, quantity}` | Variant must be sellable (`variant_unavailable` otherwise). `existing + new` quantity is checked against available stock under a row lock (`insufficient_stock`). |
| Change quantity | `PATCH carts/{cart}/lines/{line}` | 1–9999, checked against stock. Scoped binding (`line_not_found`). |
| Remove line / clear | `DELETE …/lines/{line}`, `DELETE …/lines` | Clear is audited (`pos.cart.cleared`) |
| Void | `DELETE carts/{cart}` | Open or held carts only; audited |

Every mutation ends in `PosCartService::recalculate()`:

1. Each line is re-priced from the live variant price. A warning is added when a price changed.
2. Lines that are no longer sellable are flagged.
3. `PromotionEngine::quote()` runs with `channel = pos` for the automatic campaign and the coupon.
4. The manual discount is applied, capped by the configured share of subtotal and never above what remains after promotions.
5. Tax is `floor(taxable × tax_rate_bps / 10000)` using the shared `shopmind.commerce.tax_rate_bps`. It is currently 0 and is not hardcoded.
6. `total = subtotal − discount + tax`.

## 3. Customer

- Walk-in is the default (`customer_user_id = null`). No registration is required.
- `GET customers?q=` needs at least 2 characters and returns at most 8 active customers. It shows the name, a masked email (`de***@example.com`) and a masked phone.
- `PUT carts/{cart}/customer` attaches only active customer accounts (`customer_invalid` otherwise). `null` returns to walk-in.
- The receipt shows an abbreviated name ("Demo C."), never email, phone or address.
- **Not implemented:** minimal customer creation at the counter. Customer accounts need an email and password and are created through storefront registration, so no half-built accounts are made from the till.

## 4. Discounts

- **Coupon:** `POST carts/{cart}/coupon`. Validated by `PromotionEngine` with `channel = pos`. Only coupons whose `eligibility.channels` includes `pos` are accepted; a coupon with no channel list is web-only. Usage limits, minimum spend and the stacking policy are enforced server-side. Checkout recalculates in strict mode, so a coupon that became invalid fails the sale instead of being silently dropped.
- **Manager discount:** `POST carts/{cart}/manual-discount`.
  - `type` is `fixed` (minor units) or `percent` (basis points, ≤ 100%), and a `reason` is required.
  - Needs `pos.manage`, checked in the service: `403 manual_discount_forbidden` for Support/cashiers.
  - Capped by `POS_MAX_MANUAL_DISCOUNT_BPS` (default 20%).
  - Apply and remove are audited (`pos.cart.manual_discount_applied` / `_removed`) with the before and after values.
- There is no line-level price override endpoint, so unit prices always come from the catalog.

## 5. Checkout (`POST carts/{cart}/checkout`)

The request carries `payment_method`, `amount_tendered_minor`, `idempotency_key` (the client sends `pos-{cartId}-{uuid}`, reused on retry) and `expected_total_amount_minor`.

1. **Replay safety:** a cart already marked paid returns its existing sale. A known idempotency key returns the same sale for the same cart, or `409 idempotency_key_conflict` for a different cart.
2. The shift is open and owns the cart; the cart is open and not empty.
3. **Payment method gate:** the method must be configured **and** in `SETTLEABLE_METHODS` (cash). Otherwise `422 payment_method_unavailable`, before anything is written.
4. Inside one DB transaction:
   1. Lock the cart (`lockForUpdate`).
   2. Recalculate in strict mode from the live catalog and promotions.
   3. Validate stock against the register warehouse.
   4. Compare the total with `expected_total_amount_minor`. A mismatch gives `409 pos_total_changed`, and the UI reloads the cart and asks the cashier to confirm again.
   5. Check tender ≥ total (`insufficient_tender`).
   6. Create the `orders` row: `channel=pos`, `payment_status=paid`, `fulfillment_status=fulfilled`, `shipping_method_code=pos_pickup`.
   7. For each line, reserve then `convertToFulfillment` (a consume movement), and create an `order_items` row linked to the reservation.
   8. Create the coupon redemption and increment `redemption_count`.
   9. Create the `payment_attempts` row: provider `pos_register`, `method_code=cash`, status `succeeded`, with tender, change and register in the payload.
   10. Build the receipt snapshot (`PosReceiptBuilder`), create the `pos_sales` row and mark the cart `paid`.
   11. Record order timeline entries (placed / paid / fulfilled) and the audit event `pos.sale.completed`.
5. Any exception rolls the whole transaction back: no order, no payment, no stock movement.

**Client side:** the Review sale dialog shows the server total. The confirm button is guarded against double submission (`inFlight` ref). The same idempotency key is reused until the sale succeeds.

## 6. Receipt

- `GET sales/{sale}/receipt` returns the stored `receipt_payload` snapshot, so later price changes never alter a printed receipt.
- The payload holds: store name and phone, receipt and order numbers, date (Asia/Dhaka), register, cashier initials, customer initials, lines (name, variant label, SKU, quantity × unit, line total), subtotal, discount lines, tax, total, method, status, tendered and change.
- `ReceiptView.tsx` renders a monospace layout about 80 mm wide. `printReceipt.ts` prints it through the `@media print` rules in `index.css` (only the receipt prints).

## 7. Hold / resume (backend-supported)

- `POST carts/{cart}/hold {label?}`: open, non-empty carts only. Sets `status=held`, `held_at` and `hold_label`. Audited.
- `GET registers/{register}/held-carts` lists the held carts for that register.
- `POST carts/{cart}/resume`: needs an open shift on the **same register** (`register_mismatch` otherwise). Moves the cart to the current shift, clears `held_at` and `hold_label`, recalculates prices and promotions, and is audited with the before state.
- Discard runs `DELETE carts/{cart}` (void).
- **Held carts do not reserve stock**, so availability is rechecked on resume and again at checkout.

## 8. Returns (`pos.manage`)

- `GET sales/{sale}/return-eligibility` returns, per line, the sold, returned and returnable quantities and the prorated unit refund, plus the refundable remainder.
- `POST sales/{sale}/returns` `{type, reason, lines}` needs an open shift and a reason. Inside the transaction it locks the sale and then:
  - rejects quantities above `sold − already returned` (`return_qty_exceeded`) and duplicate lines;
  - restocks with a `return` movement through `MovementLedger` (idempotency key `pos-ret-{ref}-{variant}`);
  - prorates the refund (`floor(unit × total / subtotal)`); the final return settles the rounding residue, and refunds never exceed what was paid;
  - refunds **cash only**. Any other original method gives `refund_method_unavailable` and must go through the Payments refund flow, so no refund is faked;
  - sets the sale to `partially_returned` or `returned`, and the order `payment_status` to `partially_refunded` or `refunded` (`status=returned` when fully returned), with timeline entries;
  - writes the audit event `pos.return.processed` with the lines and amount.
- Exchanges are supported by the API for **same-price** items only. The Admin Returns page offers returns only.

## 9. Shift close

Expected cash is the opening float, plus cash sales in every post-sale status, minus cash refunds. The counted amount and the variance are stored, and the close is audited (`pos.shift.closed`).
