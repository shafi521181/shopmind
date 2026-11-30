# Checkpoint J — Production Configuration Readiness

**No secret values are recorded here. No credentials invented. No live payment charged.**

Presence-only scan of local env files (2026-11-17). Local Laragon ≠ production.

## Checklist

| Area | Status | Notes |
|------|--------|-------|
| Database connection | **PASS** (local) | `/api/v1/health` + `/api/v1/ready` **200**; DB check ok in ready body |
| Laravel `APP_KEY` / `APP_URL` | Present locally | Must be distinct production values |
| Sanctum / CORS origins | Present locally (`SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL`, `ADMIN_URL`) | Prod must allowlist real origins only |
| Payment provider (SSLCommerz / bKash / webhook) | **BLOCKED** | `PAYMENT_PROVIDER`, store IDs/passwords, webhook secrets **absent** in backend `.env` |
| AI provider keys (server-side) | **BLOCKED** | `AI_PROVIDER` / `OPENAI_API_KEY` **absent**; live AI not production-ready |
| CMS revalidation secret | **BLOCKED** | Storefront expects `CMS_REVALIDATE_SECRET` (`src/app/api/revalidate/cms/route.ts`); absent in storefront `.env.local` and backend env scan |
| Object storage | **BLOCKED** / incomplete | `FILESYSTEM_DISK` empty locally; prod needs S3/MinIO |
| Redis / queues | Partial | `REDIS_HOST` / `QUEUE_CONNECTION` present locally; prod workers/scheduler not validated in J |
| Laravel scheduler | **NOT TESTED** | Requires OS cron / Task Scheduler in prod |
| Email provider | Present keys locally (`MAIL_*`) | Delivery not verified in J |
| SSL / domain | Local HTTP only | **BLOCKED** for production HTTPS cutover |
| Logging / monitoring | Incomplete | `LOG_CHANNEL` empty in presence scan; no APM verified |
| Backup / rollback | Documented in Checkpoint H | Operator schedule required; not destructively retested |

## Rule

Missing production credentials → gate **BLOCKED**. Do not copy secrets into docs. Do not commit `.env`.
