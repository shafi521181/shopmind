# Production Architecture

## Applications

| Tier | Tech | Responsibility |
|------|------|----------------|
| Storefront | Next.js 15 (App Router) | Customer UX; CSRF-aware API client; hybrid→live adapters |
| Admin | Vite React SPA | Staff RBAC console |
| API | Laravel 12 + Sanctum | Source of truth for catalog, cart, checkout, inventory, payments orchestration, AI, CRM |
| Data | MySQL 8.4 | Transactional authority (money as integer minor units) |
| Cache/Queue/Session | Redis | Production recommendation |
| Search | Meilisearch (optional) | Ranking; keyword fallback if down |
| Media | S3-compatible | Catalog uploads (MIME-validated) |

## Trust boundaries

```
Browser (storefront/admin)
    │  HTTPS + cookies (Sanctum SPA)
    ▼
Nginx TLS termination
    ▼
Laravel API  ──RBAC──► staff routes
    │
    ├── MySQL (orders, inventory_balances, audit_events)
    ├── Redis (jobs, cache, sessions)
    ├── Payment webhooks (signed, idempotent)
    └── Outbound: mail, SMS, shipping, OpenAI (when enabled)
```

## Single-vendor constraint

No marketplace seller subsystem. One merchant catalog and inventory.

## AI principles in production

- Ground answers on published catalog only.
- Never invent stock, prices, payment success, or courier tracking.
- Prompt-injection heuristics + forbidden actions (`place_order`, `initiate_payment`).
- Prefer sandbox AI until cost/latency monitoring is live.

## Failure modes (expected)

| Failure | User-facing behavior |
|---------|----------------------|
| Search down | Keyword/catalog fallback or unavailable copy |
| AI down | Graceful unavailable; classic browse works |
| Payment unknown | Do not retry blindly; staff reconcile |
| Inventory conflict | 422 `insufficient_stock`; cart refresh |
| Webhook duplicate | Idempotent no-op |

## Related architecture docs

- `docs/architecture/system-overview.md`
- `docs/architecture/api-conventions.md`
- `docs/architecture/database-ownership-matrix.md`
- `docs/architecture/phase-28-system-integration.md`
