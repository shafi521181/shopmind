# API Conventions

## Base

- Prefix: `/api/v1`
- Content type: `application/json`
- Auth: Laravel Sanctum (SPA cookies and/or Bearer tokens)

## Success envelope

```json
{
  "data": {}
}
```

Collections may include:

```json
{
  "data": [],
  "meta": { "current_page": 1, "per_page": 20, "total": 0 }
}
```

Paginated lists must sort deterministically: every sort ends with a unique tie-breaker
(`id DESC` in `ProductQueryService` and `CmsArticleService::publicList`) so page N and N+1
never overlap or skip rows. Public catalog listing (`GET /catalog/products`) accepts `page`,
`per_page`, `brand` (slug/id, comma-separated = any), `on_sale` (active compare-at sale window),
and minor-unit `min_price`/`max_price`. Storefront pagination rules:
`docs/storefront/global-pagination-architecture.md`.

## Error envelope

```json
{
  "message": "The given data was invalid.",
  "errors": {
    "email": ["The email field is required."]
  }
}
```

Unauthenticated:

```json
{ "message": "Unauthenticated." }
```

## Versioning

- Breaking changes → new version prefix (`/api/v2`) or negotiated compatibility policy documented before release.
- Non-breaking additive fields allowed in `v1`.

## Layering

1. Route → Controller (thin)
2. Form Request validation
3. Policy authorization
4. Action/Service domain logic
5. API Resource response

## Health

- `GET /api/v1/health` — liveness only (no infrastructure driver/host leakage)
- `GET /api/v1/ready` — readiness; `checks.database` is `ok` or `unavailable` only

## Auth (Phase 12)

- Sanctum SPA cookies + CSRF (`/sanctum/csrf-cookie`)
- See `backend/docs/authentication-architecture.md`

## Catalog (Phase 14)

- Public: `GET /api/v1/catalog/*` — published products only; no stock fields
- Staff: ` /api/v1/staff/catalog/*` — requires `catalog.manage`
- Money: `amount_minor` + `currency_code` (see price display contract)
- OpenAPI: `backend/docs/openapi-catalog.yaml`
- Architecture: `docs/architecture/phase-14-catalog-api.md`

## Inventory (Phase 15)

- Staff: `/api/v1/staff/inventory/*` — requires `inventory.manage`
- Approvals: `inventory.approve` for large adjustments
- Stock truth: `inventory_balances` + append-only `inventory_movements`
- PO `incoming` is not sellable until GRN
- Architecture: `docs/architecture/phase-15-inventory.md`

## Cart / Checkout / Orders (Phase 16)

- Cart: `/api/v1/cart` with `X-Cart-Token` header (guest) or Sanctum user
- Checkout: `/api/v1/checkout/sessions` — server recomputes totals; idempotent submit
- Customer orders: `/api/v1/customer/orders`
- Staff orders/fulfillment: `/api/v1/staff/orders` — `orders.manage`
- Payment success is never taken from frontend redirects
- Architecture: `docs/architecture/phase-16-cart-checkout-orders.md`

## Payments / COD / Shipping / Returns (Phase 17)

- Webhooks: `POST /api/v1/webhooks/payments/{provider}` (signature + idempotent)
- Online initiate: `POST /api/v1/orders/{orderNumber}/payments/initiate`
- COD staff: `/api/v1/staff/cod/*` (collection ≠ delivery)
- Shipping: serviceability public; register/sync under `/api/v1/staff/shipments/*`
- Returns: `/api/v1/returns` + staff return/refund actions
- Architecture: `docs/architecture/phase-17-payments-shipping-returns.md`

## CRM / Omnichannel (Phase 18)

- Channel webhooks: `POST /api/v1/webhooks/channels/{channel}` (idempotent; live channels refuse without credentials)
- Tickets: `/api/v1/tickets` + staff assign/escalate/resolve (`tickets.manage`)
- Conversations / website chat: `/api/v1/conversations` + AI approve/reject + handoff
- Customer 360 / consent / segments: `/api/v1/staff/crm/*` (`crm.view` / `crm.manage`)
- Knowledge base: public `/api/v1/kb/*`; staff write with `kb.manage`
- Delivery status never `delivered` without provider confirmation
- Architecture: `docs/architecture/phase-18-crm-omnichannel.md`

## AI Intelligence (Phase 19)

- Sessions/chat: `/api/v1/ai/sessions*` (rate-limited `throttle:ai`)
- Search/recommend/compare/advise/QA: `/api/v1/ai/*`
- Staff usage/evals: `/api/v1/staff/ai/*` (`ai.view` / `ai.manage`)
- MySQL grounds all product facts; Meilisearch optional; sandbox default
- Architecture: `docs/architecture/phase-19-ai-intelligence.md`

## CMS / SEO / Promotions / Rewards (Phase 20)

- Public CMS: `/api/v1/cms/homepage`, pages, articles, redirect resolve
- Staff CMS: `/api/v1/staff/cms/*` (`cms.manage` / `cms.publish`)
- Promotions quote: `POST /api/v1/promotions/quote` (server-side)
- Staff campaigns/coupons: `/api/v1/staff/promotions/*`
- Rewards: `/api/v1/me/rewards/*` + staff issue/credit (`loyalty.manage`)
- Architecture: `docs/architecture/phase-20-cms-seo-promotions-rewards.md`

## B2B / Quotation / POS (Phase 21)

- Staff B2B: `/api/v1/staff/b2b/*` (`b2b.view` / `b2b.manage` / `b2b.quote_approve`)
- Credit limit: `POST /api/v1/staff/finance/companies/{company}/credit-limit` (`finance.credit`)
- Staff POS: `/api/v1/staff/pos/*` (`pos.operate` / `pos.manage`)
- Quote→order and POS sales reuse shared `orders` + inventory; offline sync rejects on failed revalidation
- OpenAPI: `backend/docs/openapi-b2b-pos.yaml`
- Architecture: `docs/architecture/phase-21-b2b-quotation-pos.md`

## Finance / Reconciliation / Analytics (Phase 22)

- Finance reports: `/api/v1/staff/finance/reports/*` (`finance.view`)
- Reconciliation: settlements/bank/COD/POS + exceptions (`finance.reconcile`)
- Ops: credit notes, receivables, chargebacks, period close (`finance.manage|approve|period_close`)
- Exports: `/api/v1/staff/finance/exports` (`finance.export`) — masked
- Analytics: `/api/v1/staff/analytics/*` (`analytics.view|export`)
- Metric registry: `docs/architecture/metric-definitions.md`
- OpenAPI: `backend/docs/openapi-finance-analytics.yaml`
- Architecture: `docs/architecture/phase-22-finance-analytics.md`

## Admin design system (Phase 23)

- App: `/admin` (Vite React, port 5174) — custom shell, not a purchased template
- Auth: Sanctum SPA CSRF + `POST /auth/login` with `portal=staff`
- Dashboard consumes `/staff/analytics/dashboard`, `/staff/orders`, inventory alerts, tickets, finance approvals, AI usage
- Nav visibility is UX-only; backend RBAC remains authoritative
- Architecture: `docs/architecture/phase-23-admin-design-system.md`

## Admin commerce operations (Phase 24)

- Catalog / inventory / orders staff UIs under `/admin` → `/commerce/catalog|inventory|orders`
- Consumes existing `/api/v1/staff/catalog|inventory|orders` (+ returns) endpoints
- Destructive and status-transition actions require confirmation; 409 treated as concurrency conflict
- Architecture: `docs/architecture/phase-24-admin-commerce-operations.md`

## Admin CRM / growth / CMS / B2B (Phase 25)

- Modules under `/customers`, `/growth`, `/content/cms`
- Staff list endpoints added for customers, conversations, campaigns, coupons, CMS pages/articles, gift cards, referrals, abandoned carts
- Approvals remain permission-split (`*.approve` / `cms.publish` / `b2b.quote_approve`)
- Architecture: `docs/architecture/phase-25-admin-crm-growth-content-b2b.md`

## Admin AI / finance / analytics / POS / reviews (Phase 26)

- Modules under `/ai`, `/finance`, `/finance/analytics`, `/commerce/pos`, `/content/reviews`
- AI config responses expose only configured flags (never provider secrets)
- Finance/analytics screens consume report and list APIs without inventing metrics
- Architecture: `docs/architecture/phase-26-admin-ai-finance-analytics-pos-reviews.md`

## Admin governance / security / settings (Phase 27)

- Modules under `/admin/users`, `/admin/settings`
- Staff invites, RBAC matrix, approvals, MFA, audit, API credentials, webhooks, settings rollback
- Secrets shown once only; audit events immutable; self-approval blocked by policy
- Architecture: `docs/architecture/phase-27-admin-governance-security-settings.md`

## System integration (Phase 28)

- Storefront CSRF + cart token client; CORS exposes `X-Cart-Token`
- Shared typed contracts (`types/contracts.ts`) + `unwrapList` pagination helpers
- Money: API `amount_minor` / UI major mapper — never invent stock from catalog cards
- Hybrid live/fixture mode: `NEXT_PUBLIC_INTEGRATION_MODE`
- Architecture: `docs/architecture/phase-28-system-integration.md`
- Blockers: `docs/architecture/phase-28-configuration-and-blockers.md`
