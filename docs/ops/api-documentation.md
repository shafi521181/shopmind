# API Documentation (Production Handoff)

Canonical conventions: [`docs/architecture/api-conventions.md`](../architecture/api-conventions.md).

## Base URL

- Production: `https://api.example.com/api/v1`
- Health: `GET /api/v1/health` (no infra leakage)
- Ready: `GET /api/v1/ready` (includes DB check)

## Auth

| Client | Mechanism |
|--------|-----------|
| Storefront / Admin SPA | Sanctum stateful cookies + CSRF (`/sanctum/csrf-cookie`, `X-XSRF-TOKEN`) |
| Automation (future) | Personal access / API credentials via governance — secrets shown once |

## Key public commerce routes

| Area | Prefix |
|------|--------|
| Catalog | `/catalog/products`, `/categories`, `/brands` |
| Cart | `/cart` (+ `X-Cart-Token`) |
| Checkout | `/checkout/sessions` |
| Payments webhook | `POST /webhooks/payments/{provider}` |
| AI | `/ai/sessions` (throttled) |
| CMS | `/cms/...` |
| Customer orders | `/customer/orders` (auth) |

## Staff routes

All under `/staff/*` with `auth:sanctum` + `staff:{permission}`. UI hiding is **not** authorization.

## Money

Server money uses `amount_minor` + `currency_code`. Clients must not trust browser-submitted totals.

## Idempotency

Checkout sessions, payment webhooks, POS, finance imports — prefer `idempotency_key` / provider event IDs.

## Errors

- `422` validation / domain (`code` may be present, e.g. `insufficient_stock`)
- `401` unauthenticated
- `403` forbidden (`code: forbidden`)
- `429` rate limited

## OpenAPI

No generated OpenAPI bundle ships in Phase 30. Prefer Feature tests + this doc + `api-conventions.md` until an OpenAPI phase is approved.
