# Checkpoint K — Environment Variable Inventory

**Date:** 2026-11-17  
**Sources:** `backend/.env.example`, `backend/.env.production.example`, `storefront/.env*.example`, `admin/.env*.example`, `config/shopmind.php`, Next revalidate route.  
**Rule:** Exact names from the repository. No invented names. No real secrets in git.

## Classification legend

| Tag | Meaning |
|-----|---------|
| REQ | Required for production |
| OPT | Required only for optional features |
| SANDBOX | Sandbox-only / safe default |
| DEV | Development-only |
| SECRET | Secret (server env / secrets manager only) |
| PUBLIC | Non-secret (may be browser-exposed) |

## Backend (Laravel)

| Variable | Class | Notes |
|----------|-------|-------|
| `APP_NAME` | PUBLIC | Branding |
| `APP_ENV` | REQ | Must be `production` |
| `APP_KEY` | REQ · SECRET | `php artisan key:generate` |
| `APP_DEBUG` | REQ | Must be `false` in production |
| `APP_URL` | REQ · PUBLIC | API public HTTPS URL |
| `LOG_CHANNEL` / `LOG_STACK` / `LOG_LEVEL` | REQ | Prefer `warning`+ in prod |
| `DB_CONNECTION` `DB_HOST` `DB_PORT` `DB_DATABASE` `DB_USERNAME` `DB_PASSWORD` | REQ · SECRET (password) | MySQL 8.x |
| `SESSION_DRIVER` | REQ | Prefer `redis` |
| `SESSION_LIFETIME` `SESSION_ENCRYPT` `SESSION_PATH` `SESSION_DOMAIN` | REQ | Secure cookies |
| `SESSION_SECURE_COOKIE` | REQ | `true` in prod |
| `SESSION_HTTP_ONLY` `SESSION_SAME_SITE` | REQ | Defaults ok |
| `FILESYSTEM_DISK` | REQ | Prefer `s3` |
| `QUEUE_CONNECTION` | REQ | Prefer `redis` |
| `CACHE_STORE` | REQ | Prefer `redis` |
| `REDIS_CLIENT` `REDIS_HOST` `REDIS_PASSWORD` `REDIS_PORT` | REQ (if redis) · SECRET (password) | |
| `MAIL_MAILER` `MAIL_HOST` `MAIL_PORT` `MAIL_USERNAME` `MAIL_PASSWORD` `MAIL_FROM_*` | REQ · SECRET | Auth/notifications |
| `AWS_*` `FILESYSTEM_CLOUD` | OPT · SECRET | Object storage |
| `SCOUT_DRIVER` `MEILISEARCH_*` | OPT · SECRET (key) | Search |
| `AI_PROVIDER` | SANDBOX default | `sandbox` \| `openai` |
| `OPENAI_ENABLED` `OPENAI_API_KEY` `OPENAI_ORGANIZATION` `OPENAI_MODEL` `OPENAI_BASE_URL` `OPENAI_TIMEOUT` `OPENAI_MAX_RETRIES` | OPT · SECRET | Live AI gate |
| `AI_RATE_LIMIT_*` `AI_TOKEN_BUDGET` `AI_STREAMING_ENABLED` | OPT | Limits |
| `PAYMENT_PROVIDER` | SANDBOX default | `sandbox` \| `sslcommerz` \| `bkash` |
| `PAYMENT_SANDBOX_WEBHOOK_SECRET` | SANDBOX · SECRET | |
| `SSLCOMMERZ_*` `BKASH_*` | OPT · SECRET | Live adapters **not shipped** (see payment doc) |
| `STRIPE_*` | OPT · SECRET | Present in env templates; **not wired** in `PaymentProviderManager` |
| `SHIPPING_PROVIDER` `PATHAO_*` `STEADFAST_*` | OPT · SECRET | Courier |
| `CMS_REVALIDATE_SECRET` | REQ · SECRET | Paired with storefront |
| `CMS_STOREFRONT_REVALIDATE_URL` | REQ | Default `{FRONTEND_URL}/api/revalidate/cms` |
| `CMS_STOREFRONT_PREVIEW_URL` | OPT | Preview |
| `FRONTEND_URL` `ADMIN_URL` | REQ · PUBLIC | Exact SPA origins |
| `SANCTUM_STATEFUL_DOMAINS` | REQ | Hosts without scheme |
| `OTP_*` `TWILIO_*` | OPT · SECRET | Mobile OTP |

## Storefront (Next.js)

| Variable | Class | Notes |
|----------|-------|-------|
| `NEXT_PUBLIC_APP_URL` | REQ · PUBLIC | |
| `NEXT_PUBLIC_API_BASE_URL` | REQ · PUBLIC | `/api/v1` |
| `NEXT_PUBLIC_API_ORIGIN` | REQ · PUBLIC | |
| `NEXT_PUBLIC_APP_NAME` | PUBLIC | |
| `NEXT_PUBLIC_INTEGRATION_MODE` | REQ | Must be `live` in prod |
| `NEXT_PUBLIC_USE_*_FIXTURES` | DEV/demo | Must be `false` in prod |
| `NEXT_PUBLIC_AI_*` / auth feature flags | OPT · PUBLIC | Capability toggles only |
| `CMS_REVALIDATE_SECRET` | REQ · SECRET | **Server-only** — never `NEXT_PUBLIC_` |

## Admin (Vite)

| Variable | Class | Notes |
|----------|-------|-------|
| `VITE_APP_URL` | REQ · PUBLIC | Build-time |
| `VITE_API_BASE_URL` | REQ · PUBLIC | |
| `VITE_API_ORIGIN` | REQ · PUBLIC | |
| `VITE_APP_NAME` | PUBLIC | |
| `VITE_APP_ENV` | REQ | `production` |

## Sanitized templates (committed)

- `backend/.env.production.example`
- `storefront/.env.production.example`
- `admin/.env.production.example`

Updated in Checkpoint K to include CMS revalidation + payment/AI gate flags (empty secrets).
