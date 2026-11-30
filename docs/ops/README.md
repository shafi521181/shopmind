# ShopMind AI — Operations Handoff (Phase 30)

**Date:** 2026-11-16  
**Verdict:** Deployment **scaffolding and documentation** complete. **Production go-live is NOT authorized** while Phase 28/29 blockers remain (live payments, provider credentials, Playwright CI browsers, residual dependency advisories).

## Guide index

| Document | Audience |
|----------|----------|
| [phase-30-handoff.md](./phase-30-handoff.md) | Release managers — master summary |
| [production-deployment-guide.md](./production-deployment-guide.md) | DevOps |
| [environment-configuration.md](./environment-configuration.md) | DevOps / platform |
| [architecture-production.md](./architecture-production.md) | Architects |
| [database-backup-restore.md](./database-backup-restore.md) | DBAs / on-call |
| [operational-runbook.md](./operational-runbook.md) | On-call engineers |
| [monitoring-guide.md](./monitoring-guide.md) | SRE |
| [incident-response-guide.md](./incident-response-guide.md) | On-call |
| [api-documentation.md](./api-documentation.md) | Integrators |
| [admin-user-guide.md](./admin-user-guide.md) | Staff operators |
| [known-limitations.md](./known-limitations.md) | Product / eng |
| [release-checklist.md](./release-checklist.md) | Release managers |

## Hard rules

1. No destructive production actions without explicit written authorization.
2. No live payment enablement without verified provider credentials **and** sandbox→live test evidence.
3. Do not claim production readiness while P0 blockers in `docs/testing/release-blockers.md` remain open.
