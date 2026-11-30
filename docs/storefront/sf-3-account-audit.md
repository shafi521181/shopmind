# SF-3 account audit

Date: 2026-11-20. API `http://127.0.0.1:8001`. Storefront `http://127.0.0.1:3000`.

## Reused

- `GET /api/v1/auth/user`, customer login with `portal=customer`.
- `GET /api/v1/customer/orders` and `GET /api/v1/customer/orders/{orderNumber}` behind `auth:sanctum`, `account.active`, `customer`.
- `POST /api/v1/returns` and `GET /api/v1/returns/{productReturn}`.
- `OrderService::findOwned` still returns 404 unless the caller is the customer who owns the order.
- `Shopper::customer()` and the single host-only session cookie from SF-2.1 are unchanged.
- Return eligibility stays in `ReturnService`: `window_days` default 7, fulfillment `fulfilled` or `partial`, returnable quantity `quantity_shipped - quantity_cancelled`.

## Missing before this checkpoint

- Account pages read fixture `listAccountOrders`.
- `/orders/track` rendered the design fixture.
- No customer order summary.
- No customer returns list.
- No guest verification. Confirmation lived only in `sessionStorage`.
- Order history loaded full order rows, including addresses.
- Staff order detail did not load `returns`, so a customer return did not appear on the admin order screen.
- Open return quantities were not subtracted, so a second request could exceed the shipped quantity.

## Not changed

- Authentication guard, session cookie, and CSRF host (`127.0.0.1`).
- `Env::disablePutenv()` and the Apache API on port 8001.
- Historical order ownership. `ORD-20261120-KMWR1EMU` remains the staff-owned SF-2 order.
- COD is not marked paid.
- Redis is still not available. Cache, session, and queue stay on the database.
