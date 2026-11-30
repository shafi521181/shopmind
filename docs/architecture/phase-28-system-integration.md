# Phase 28 — Complete ShopMind AI System Integration

**Date:** 2026-11-16  
**STOP after this phase.**

## Objective

Connect storefront (Next.js), admin (Vite React), and Laravel API with validated contracts, hybrid live/fixture adapters, failure handling, integration tests, and an honest blocker report.

## Contract standards

| Concern | Standard |
|---------|----------|
| Success envelope | `{ data, meta? }` (`ApiResponse`) |
| Validation errors | `{ message, errors }` (422) |
| Auth / forbidden | `{ message }` / `{ message, code: "forbidden" }` |
| Money | `{ amount_minor, currency_code, formatted, … }` — storefront maps to UI `{ amount, currency }` majors |
| Cart token | Body `data.cart_token` **and** `X-Cart-Token` header (CORS exposed) |
| Pagination | Resource collections: top-level `data[]`+`meta`; staff `ApiResponse::data($paginator)` may nest `data.data[]` — clients use `unwrapList` |
| Auth | Sanctum SPA cookies + CSRF (`/sanctum/csrf-cookie`, `X-XSRF-TOKEN`) |

Typed contracts: `storefront/src/types/contracts.ts`, `admin/src/types/contracts.ts`.

## Integration mode (storefront)

`NEXT_PUBLIC_INTEGRATION_MODE`:

| Mode | Behavior |
|------|----------|
| `fixture` | Local adapters only (default for demos) |
| `live` | Laravel only — empty/fail when API unavailable |
| `hybrid` | Try live, fall back to fixtures |

Live clients: `storefront/src/services/live/*` (catalog, cart, checkout, auth, AI, CMS).

## Wired flows

1. **Catalog** — `/catalog/products|categories|brands` mappers + hybrid fallback  
2. **Cart** — `/cart` + `X-Cart-Token` persistence  
3. **Checkout** — live session start/submit when `live` or `USE_CHECKOUT_FIXTURES=false`; payment never trusted from browser alone  
4. **Homepage** — `/cms/homepage` reachability with shell fallback  
5. **AI** — live session/chat/search/compare/escalate helpers  
6. **Admin** — already Sanctum-wired through Phase 24–27  
7. **CORS** — `X-Cart-Token`, `X-Correlation-Id` exposed  

## Security verification (checklist)

| Check | Status |
|-------|--------|
| Auth boundaries (staff middleware) | Enforced on `/staff/*` |
| RBAC | `StaffRole` default-deny |
| Customer data ownership | Customer routes use `auth:sanctum` + ownership in services |
| Server-side pricing | Cart/checkout recalculate via `CartPricingService` |
| Idempotency | Checkout `idempotency_key`; place-order lock on fixtures |
| Audit events | Governance + commerce services write `audit_events` |

## Failure handling

Storefront `lib/api-errors.ts` classifies: timeout, network, auth, search/AI unavailable, payment unknown, inventory conflict, session expiry (401).

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Backend `Phase28ContractTest` | **4 passed** (catalog money, cart token, RBAC, health/ready) |
| Backend `Phase28IntegrationFlowsTest` | **6 passed** (guest checkout, auth order, publish+inventory, AI+support, B2B RFQ, inventory conflict) |
| Storefront vitest | **47 passed** (21 files) — hybrid adapters, mappers, api-errors, homepage empty-when-no-fixtures |
| Admin `tsc -b && vite build` | **Passed** |

Related deeper coverage (not re-run as Phase 28 gate): `CartCheckoutOrderTest`, `PaymentCodShippingReturnTest`, `AiIntelligenceTest`, `CrmOmnichannelTest`, `B2bPosPhase21Test`.

## Configuration

See `docs/architecture/phase-28-configuration-and-blockers.md`.

## Out of scope

Phase 29+ (ops hardening beyond this integration baseline).
