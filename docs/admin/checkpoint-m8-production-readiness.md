# Checkpoint M8 — Production Readiness Audit

**Audit Date:** 2026-11-18  
**Strict Validator:** `php infrastructure/scripts/validate-production-config.php --strict` → **EXIT 1 (BLOCKED / FAIL for Production)**  
**Migrations Status:** `34/34` migrations ran cleanly (`Batch 1`–`9`), additive only.

## Readiness Checklist

| Domain | Current State | Production Status | Evidence / Blocker |
|---|---|---|---|
| **Application Code & Tests** | 168 Laravel tests, 33 Admin Vitest, 64 Storefront Vitest, 0 TS/PHP-lint/ESLint errors, Admin & Storefront production builds pass | **READY** | Verified in `checkpoint-m8-regression-results.md` |
| **Database & Schema** | MySQL 8.4 running locally; 34 additive migrations verified | **READY (Schema)** | `php artisan migrate:status` |
| **Environment Configuration** | Local dev `.env` (`APP_ENV=local`) & Storefront `.env.local` (`NEXT_PUBLIC_INTEGRATION_MODE=hybrid`, fixture flags `true`) | **BLOCKED** | `validate-production-config.php --strict` reported 6 FAILs + 1 WARN |
| **Payment Gateways** | SSLCommerz & bKash adapters implemented and contract-tested (`SslCommerzBkashAdapterTest`); `PAYMENT_PROVIDER=sandbox`, `*_SANDBOX=true` | **BLOCKED** | Production merchant credentials absent; live gateway mode not activated |
| **AI & Semantic Search** | OpenAI & Meilisearch integrations implemented; credentials absent → honest sandbox/SQL fallback | **BLOCKED (if live AI required)** | Absent `OPENAI_API_KEY` and `MEILISEARCH_KEY` |
| **Email / SMS / WhatsApp** | `MAIL_MAILER=log`; no SMTP/SMS/WhatsApp keys configured | **BLOCKED** | Outbound customer email/SMS/WhatsApp requires live provider credentials |
| **CMS Revalidation** | Storefront `/api/revalidate/cms` implemented (`503` without secret) | **BLOCKED** | Paired `CMS_REVALIDATE_SECRET` missing in `.env.local` / backend `.env` |
| **Domain, SSL, Redis, Workers & Storage** | Nginx/systemd/docker/backup templates exist under `infrastructure/` | **PREPARED / BLOCKED** | Not provisioned on live host (local dev uses `127.0.0.1` HTTP, `database` queue, local `public` disk) |

## Exact Production Blockers (Must Clear Before Any Production Deploy)
1. Provision production host with HTTPS domains, TLS certificates, Redis, MySQL backup schedule, and systemd queue/scheduler workers.
2. Configure production `.env` secrets (`APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`, `CMS_REVALIDATE_SECRET`, S3/MinIO object storage, SMTP/SMS credentials).
3. Flip Storefront production env to `NEXT_PUBLIC_INTEGRATION_MODE=live` and all `NEXT_PUBLIC_USE_*_FIXTURES=false`.
4. Obtain live SSLCommerz / bKash merchant credentials, run sandbox webhook E2E, and approve production activation per `docs/payments/checkpoint-l1-production-activation.md`.
5. Configure live `OPENAI_API_KEY` / `MEILISEARCH_KEY` (or explicitly approve sandbox fallback mode).
