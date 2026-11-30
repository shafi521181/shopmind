# COM-2B browser acceptance

Isolated stack: API `8023`, storefront `3023`, admin `5183` (Vite proxy → 8023), MySQL `shopmind_com2b`. Playwright channel `msedge`.

## Account Orders

Script: `storefront/e2e/com2b-account.mjs` — exit 0.

| Step | Result |
| --- | --- |
| Customer login | 200 |
| Orders list | Both seeded orders visible (~8.9–10.7 s including cold navigation) |
| Orders API from browser session | 200, ~152–363 ms |
| Order detail | Product name, Sky Blue, price snapshot, status markers present |
| Session after refresh | Persisted |
| View details link | Navigated to `/account/orders/{ref}` |
| Widths 320–1440 detail | overflow 0 |
| Mobile list 390 | overflow 0 |
| Logout | Redirected to login |
| Protected route after logout | Sign-in / session gate |
| Empty customer | “No orders yet” |
| Invalid order id | Load error / not found UI |
| Other customer order | Error UI, no Sky Blue content |

## Checkout + double-submit

Script: `storefront/e2e/com2b-checkout.mjs` — exit 0.

| Step | Result |
| --- | --- |
| PDP COM2B Linen Shirt | Visible |
| Add to Bag (after cart-ready) | POST `/cart/items` 200, items=1 |
| Cart Remove control | Visible; widths overflow 0 |
| Checkout COD form | Filled; shipping radio selected |
| Place order (second click forced) | Confirmation `ORD-20261121-MAWP5QSD` |
| POST evidence | 201 session + 201 submit (client busy blocked a second pair) |
| Success widths | overflow 0 |
| Account history after login | `/account/orders` with ORD- rows |

## Admin commerce UX

Script: `storefront/e2e/com2b-admin.mjs` — exit 0.

| Step | Result |
| --- | --- |
| Manager login via Vite proxy | 200 |
| Order detail | `ORD-20261121-COPI74IE` |
| Confirm order click | Executed |
| Overflow | 0 |

## Notes

- Direct cross-port admin/storefront sessions continue to require the optional Vite proxy (`VITE_DEV_API_PROXY`) accepted in CAT-2.2.
- First Add-to-Bag failures were pre-hydration clicks; fixed by waiting for `data-shopmind-cart-ready` and disabling the CTA while the live cart loads.
