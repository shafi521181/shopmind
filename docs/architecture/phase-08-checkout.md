# Phase 08 — Cart, Checkout & Order Confirmation

**Date:** 2026-11-16  
**Stitch sources:** `05. Shopping Cart.html`, `06.Checkout.html`, `order_confirmation.html`, `Order tracking.html`

## Critical rules

- Browser never processes payments
- Orders from the development adapter are `source: "fixture"` and must not be presented as live
- Confirmation requires `ref` + opaque `accessToken`
- Guest tracking requires `orderRef` + email (generic not-found; no enumeration)
- Payment status and fulfillment status are shown separately
- Online payment remains `pending` / unknown until a server confirms

## Routes

| Route | Role |
|-------|------|
| `/cart` | Bag, qty, variant, save-for-later, coupon, checkout CTA |
| `/checkout` | Guest / sign-in intent, BD address, shipping, COD/online, review |
| `/orders/confirmation` | Secure confirmation |
| `/orders/track` | Guest verification lookup |

## Contracts

`src/types/checkout.ts` — cart snapshot, draft, place-order, order record, track response.

## Adapters

- `services/cart.ts` — authoritative totals from catalog fixtures  
- `services/checkout.ts` — validation, placeOrder, getOrderSecure, trackGuestOrder  

## Manual QA

1. Add items → `/cart` qty/remove/variant/save-for-later  
2. Apply `WELCOME100`  
3. Checkout guest with BD hierarchy; invalid phone shows inline error  
4. Double-submit Place order — idempotent  
5. Confirmation shows pending COD/online payment ≠ paid  
6. Track with wrong email → generic failure; correct pair → order  

## Verification (2026-11-16)

- `npm run typecheck` — pass  
- `npm run test` — 35 tests pass  
- `npm run lint` — pass  
- `npm run build` — pass (`/cart`, `/checkout`, `/orders/confirmation`, `/orders/track`)
