# Phase 28 — Configuration & Remaining Blockers

**Date:** 2026-11-16  
**Honest status:** Integration adapters and contracts are in place. Full end-to-end production commerce is **not** claimed complete while provider credentials and seed data remain incomplete.

## Required local configuration

### Backend (`backend/.env`)

| Variable | Purpose | Required for |
|----------|---------|--------------|
| `APP_KEY`, DB_* | App boot | All |
| `FRONTEND_URL`, `ADMIN_URL`, `SANCTUM_STATEFUL_DOMAINS` | SPA cookie auth | Storefront + admin login |
| `PAYMENT_PROVIDER` / gateway keys | Real captures | Non-sandbox payments |
| `AI_PROVIDER`, `OPENAI_*` | Live AI | Non-sandbox assistant |
| `MEILISEARCH_*`, `SCOUT_DRIVER` | Search index | Live AI/search ranking |
| Shipping provider keys | Labels/tracking | Live fulfillment |

Public health: `GET /api/v1/health`, readiness: `GET /api/v1/ready` (includes `checks.database`).

### Storefront (`storefront/.env.local`)

```
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1
NEXT_PUBLIC_API_ORIGIN=http://127.0.0.1:8000
NEXT_PUBLIC_INTEGRATION_MODE=hybrid
NEXT_PUBLIC_USE_CATALOG_FIXTURES=true
NEXT_PUBLIC_USE_HOMEPAGE_FIXTURES=true
NEXT_PUBLIC_USE_AI_FIXTURES=true
NEXT_PUBLIC_USE_CHECKOUT_FIXTURES=true
```

Set `NEXT_PUBLIC_INTEGRATION_MODE=live` and corresponding `USE_*=false` only when Laravel is seeded and reachable.

### Admin (`admin/.env`)

```
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
VITE_API_ORIGIN=http://127.0.0.1:8000
```

## Remaining blockers (do not claim complete)

| Blocker | Impact | Mitigation today |
|---------|--------|------------------|
| Payment provider credentials missing / sandbox default | Cannot assert real gateway settlement | Sandbox + COD paths; UI must not invent “paid” |
| Meilisearch often disabled (`SCOUT_DRIVER=null`) | AI/search ranking limited | Keyword/catalog fallback + `search_unavailable` copy |
| OpenAI key optional | AI replies may be sandbox | Fixture/hybrid AI adapters |
| Shipping courier credentials missing | Live labels/tracking unavailable | Fixture tracking + staff shipping sync when configured |
| CMS homepage section → HomepagePayload full map incomplete | Homepage still shell-mapped | Live reachability check + fixture presentation |
| Auth still dual-path (fixture sessionStorage vs Sanctum) | Guest UX vs real accounts | Live auth helpers exist; flip when fixtures off |
| Public catalog omits availability/stock | Storefront shows `unknown` stock from API | Admin inventory APIs exist; public stock exposure TBD |
| Cross-browser E2E against live seeded DB | Not run in CI without services | Contract Feature + unit mapper tests |
| Webhook signing secrets / retries | Outbound delivery depends on queue workers | Admin retry queues; duplicates handled server-side where implemented |

## What is integrated

- Contract types + pagination/error helpers (`storefront` / `admin` `types/contracts.ts`)  
- CORS cart token exposure (`X-Cart-Token`, `X-Correlation-Id`)  
- Storefront CSRF-aware API client + cart token storage + failure classification  
- Live catalog/cart/checkout/AI/CMS/auth service modules with hybrid fallback  
- Homepage: fixtures off → empty commerce collections (no invented offers); CMS section map still incomplete  
- Backend Phase 28 contract + integration flow Feature tests  

## Honest completion boundary

**Do not claim production-complete integration.** Adapters and contracts are wired; live payments, Meilisearch ranking, OpenAI, courier labels, and full CMS→homepage mapping require credentials/seed and remain blocked as listed above.

## Manual verification (when providers available)

1. Seed catalog → set `NEXT_PUBLIC_INTEGRATION_MODE=live` → browse listing shows API products.  
2. Add to cart → `localStorage.shopmind.cart_token` set → checkout submit returns `order_number`.  
3. Payment webhook → order `payment_status` updates without browser guessing.  
4. Admin publish product → appears on storefront after cache/index refresh.  
5. AI escalate → support inbox conversation created.  
6. B2B RFQ → admin quotation workflow.  
