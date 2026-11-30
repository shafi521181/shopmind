# AI-1D browser tests

Browser: Cursor IDE browser on the storefront at `http://127.0.0.1:3000`. This browser injects `data-cursor-ref` (146 nodes on the homepage) and a Next.js dev overlay. It is not a clean browser.

Device metrics were set per width, then cleared with `Emulation.clearDeviceMetricsOverride` before the tab was unlocked.

## Overflow while the concierge was open

| Width | Panel | Horizontal overflow |
| --- | --- | --- |
| 320 | 320px, left 0 | None (`scrollWidth` matched `innerWidth`) |
| 375 | 375px | None |
| 390 | 390px | None |
| 430 | 430px | None |
| 768 | 440px, right gap 47px | None |
| 1024 | 440px | None |
| 1440 | 440px, viewport height 900 | None |

Cart and checkout were not opened at these widths, so overlap with those surfaces was not visually proven. The panel remains `z-60` and the bag drawer remains `z-50`, so an open concierge covers the bag. That stacking was not rechecked by opening the bag under the panel.

## Flow that was actually run

1. Homepage loaded. Categories, featured, trending, and arrivals were empty because the published catalog is empty.
2. Concierge opened with restored local history.
3. Guest message “Show shirts under ৳2,000” created or continued a session and returned no published products.
4. Variant Black / M on a stale card was selected.
5. Add to Bag failed with “Could not add this variant to the bag.” Header bag count stayed 0.
6. Product URL `/products/f1-1-qa-linen-shirt` showed “Product not found”.
7. Network log for `/` and the product route showed no `ECONNREFUSED` to port 8000. Requests that were recorded went to port 8001.
8. Console hydration text was not present in the dev overlay. CSS class names containing “hydration” were. The category grid was the empty state, so the image branch that used to mismatch was not rendered.

## Not tested in the browser

- Customer login, logout, and a second browser context.
- Rate-limit countdown.
- A fresh Bangla message.
- PDP browsing-bar update on a published product.
- Keyboard focus restoration after Escape, beyond the key being delivered.
- A non-IDE browser without `data-cursor-ref`.
- Reduced-motion, screen-reader output, and cart/checkout overlap as interactive passes.

Storefront automated checks in the same checkpoint: TypeScript clean, ESLint 0 errors and 3 existing warnings (`layout.tsx` custom font, `LiveAccount` `<img>`, unused `appearance` in `ProductGrid`), Vitest 35 files and 132 tests passed.
