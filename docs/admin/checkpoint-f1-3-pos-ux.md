# Checkpoint F1.3 — POS Terminal UX

**Route:** `/commerce/pos/checkout` (Admin, "Cashier" tab). `PosCheckoutPage` is an alias of `features/pos/terminal/PosTerminalPage`.
**Design system:** the existing M2 Admin tokens (`surface-panel`, `--color-border`, primary indigo). The reference screenshot was unavailable, so no reference colours or branding were copied.

## Layout

- **Two columns at `lg` and above:** `grid-cols-[minmax(0,65fr)_minmax(340px,35fr)]`, about 65% / 35%. Below `lg` the columns stack.
- **Fixed terminal height:** `calc(100vh - 15rem)`, minimum 560 px. The page itself doesn't scroll while selling.
- **Left, the product browser** (`ProductBrowser.tsx`):
  - A search field that also accepts barcodes (Enter scans), plus category and brand selects and a live product count (`aria-live`).
  - The product grid scrolls independently. Pagination uses Previous/Next with 24 products per page.
- **Right, the cart panel** (`<aside>`):
  - The header shows "Current sale · N items" and Clear.
  - Customer card: Walk-in customer, or a selected customer, with Find customer.
  - The scrolling region holds the cart lines (`CartLineRow`), stock warnings and the coupon and manager-discount panel (`DiscountPanel`).
  - The fixed footer holds subtotal, discount lines, tax, shipping ("In-store"), the total, the payment method buttons, Cash received with the change or short amount, and the Place order button.
- **Header actions:** Held carts, Hold cart, and the register and shift label "F1.3 QA Counter (F13-QA) · Shift #1".

A sticky-footer variant was tried and reverted: it overlapped cart lines and produced nested scrollbars at 860 px height.

## Product cards

- A placeholder or image, the name, the brand, the SKU (simple products) and the price, or a price range for products with variants.
- A stock badge: "N in stock", or "Out of stock" (dimmed and disabled).
- A "N variants" pill on products with variants.
- Accessible names: "…, add to cart" for simple products and "…, choose variant" for products with variants.
- **A simple product** adds one unit on click.
- **A product with variants** opens `VariantPickerModal`. Nothing is added until the cashier picks a full, in-stock combination.

## Variant selector

- Axis chips (for example Color and Size). A value that has no in-stock combination with the current picks is struck through.
- A combination list showing SKU, price and stock. Out-of-stock rows are disabled.
- A summary row ("Color: Black · Size: M — F13QA-PJ-BLK-M · BDT 1,850.00 · 4 available") with a quantity field, capped at the available stock with the message "Only N available".
- Nothing is pre-selected, so no arbitrary variant is ever added automatically.

## States

| State | Behaviour |
|-------|-----------|
| Loading | A spinner on first load. On later loads the current results dim (`aria-busy`). The previous request is cancelled (`AbortController`) when the search or filters change. |
| Empty | "No products found — Try another name, SKU or filter. Only published, active items are sellable." A Reset button clears the filters. |
| Error | Inline message with Retry |
| No open shift | A start-shift panel (register select plus opening float) instead of the terminal |
| Empty cart | "Cart is empty — Tap a product or scan a barcode to start a sale." Place order is disabled |
| Cart/stock warnings | Server warnings (for example a line above available stock) shown above the totals; charging is blocked until resolved |
| Sale complete | Receipt view with Print, plus New sale |

## Keyboard

- `F2` focuses search; `Escape` clears it.
- `Enter` in search scans the exact SKU or barcode and adds one unit. An unknown code (`sku_not_found`) is kept in the field, so the grid shows the matching search results instead. Other scan errors show a toast.
- `F9` opens charge review when charging is possible.
- Dialogs (variant picker, review, clear confirmation, hold, held carts) use the shared `Modal`. It focuses the dialog, closes on `Escape` and returns focus afterwards. Search is refocused after an add.

## Persistence

- The active shift id is stored in `localStorage` as `shopmind.pos.shift`. The active cart id is stored as `shopmind.pos.cart.{shiftId}`.
- The cart itself lives on the server, so a reload restores it, and its totals are re-read from the API.
- When storage is unavailable, the terminal still works; only resume-after-reload is lost.

## Money input

- `parseBdtToMinor` accepts `2,475`, `৳2475`, `BDT 2475.50` and similar, and rejects anything else.
- Tender chips offer the exact amount and the next ৳100, ৳500 and ৳1,000 roundings. The change or short amount shows on the same row.

## Screenshots (local QA run, 1030 px emulated width, sidebar collapsed)

Stored outside the repo at `%TEMP%\f13shots\`:

- `01b-no-register.jpg`: the start-shift panel.
- `02-terminal-open.jpg` and `03-terminal-collapsed.jpg`: the terminal.
- `04-variant-picker.jpg`: the variant selector, with the out-of-stock "Black · L" disabled.
- `05-cart-two-lines.jpg` and `06-cart-compact.jpg`: the cart with a simple line and a variant line, with the fixed footer.
- `07-receipt.jpg`: after the sale (terminal reset to an empty cart).
- `08-receipt-print.jpg`: the thermal receipt.

The Cursor webview could not render a true 1440 px viewport (784 CSS px at DPR 1.25), so screenshots were captured at an emulated 1030 px width.
