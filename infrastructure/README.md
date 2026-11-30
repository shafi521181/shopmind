# Infrastructure (Phase 30)

Reproducible **examples** for staging/production-like hosts.  
**No live production deploy is performed from this repository without explicit authorization.**

## Contents

| Path | Purpose |
|------|---------|
| `docker-compose.prod.example.yml` | MySQL 8.4, Redis, Meilisearch, MinIO |
| `docker-compose.staging.example.yml` | Isolated staging volumes/ports (`shopmind_staging`) |
| `nginx/shopmind.conf.example` | TLS reverse proxy for API / storefront / admin |
| `systemd/*.example` | Queue worker + scheduler timer |
| `scripts/backup-mysql.sh.example` | Logical DB backup |
| `scripts/deploy-release.sh.example` | Low-downtime release sketch (`CONFIRM=YES` gate) |

Staging ops checklist: `docs/ops/staging-deployment-checklist.md`  
Browser-commerce isolation (STAGING-DB-1): requires Docker for `shopmind_staging`; Playwright guard in `storefront/e2e/helpers/assertCommerceIsolation.ts`; API probe `GET /api/v1/testing/isolation-probe` (off by default).

## Local workstation note

Docker may be unavailable on Laragon Windows hosts. Use Laragon MySQL/Redis locally; treat this folder as the production target blueprint.

## Related docs

- `docs/ops/` — full operational handoff
- `docs/testing/release-blockers.md` — go-live blockers
