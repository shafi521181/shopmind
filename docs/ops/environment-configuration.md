# Environment Configuration Guide

## Secret boundaries

| Location | Secrets allowed? |
|----------|------------------|
| `backend/.env` | **Yes** — DB, Redis, mail, payments, AI, AWS, OTP |
| `storefront` `NEXT_PUBLIC_*` | **No** |
| `admin` `VITE_*` | **No** |
| Git repository | **Never** commit real `.env` |

Templates:

- `backend/.env.production.example`
- `storefront/.env.production.example`
- `admin/.env.production.example`

## Required production settings (API)

| Variable | Production value |
|----------|------------------|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://api…` |
| `LOG_LEVEL` | `warning` or `error` |
| `SESSION_SECURE_COOKIE` | `true` |
| `SESSION_DOMAIN` | shared parent (e.g. `.example.com`) if cookie SSO needed |
| `FRONTEND_URL` / `ADMIN_URL` | Exact SPA origins |
| `SANCTUM_STATEFUL_DOMAINS` | Hostnames **without** scheme |
| `QUEUE_CONNECTION` | `redis` |
| `CACHE_STORE` | `redis` |
| `FILESYSTEM_DISK` | `s3` (recommended) |

## CORS / cookies

- CORS allowlist = storefront + admin origins only (`config/cors.php`).
- `supports_credentials=true` ⇒ never use `*` origins.
- Exposed headers: `X-Cart-Token`, `X-Correlation-Id`.

## Rate limiting

Configured in `AppServiceProvider`: `login`, `auth`, `otp`, `ai`, plus route throttles on webhooks.

## Provider gates (keep safe defaults)

| Concern | Safe default | Live gate |
|---------|--------------|-----------|
| Payments | `PAYMENT_PROVIDER=sandbox` | Credentials + adapter + webhook tests |
| Shipping | `SHIPPING_PROVIDER=sandbox` | Pathao/Steadfast keys |
| AI | `AI_PROVIDER=sandbox` | `OPENAI_ENABLED=true` + key |
| Search | `SCOUT_DRIVER=null` | Meilisearch + index rebuild |
| OTP/SMS | `OTP_ENABLED=false` | Twilio (or approved) credentials |

## Storefront production flags

```
NEXT_PUBLIC_INTEGRATION_MODE=live
NEXT_PUBLIC_USE_*_FIXTURES=false
```

Hybrid/fixture modes are for demos only.

## Admin

```
VITE_APP_ENV=production
VITE_API_BASE_URL=https://api.example.com/api/v1
VITE_API_ORIGIN=https://api.example.com
```

## Validation commands

```bash
# API
php artisan about
curl -fsS https://api.example.com/api/v1/health
curl -fsS https://api.example.com/api/v1/ready

# Confirm debug off
php artisan tinker --execute="echo config('app.debug') ? 'BAD' : 'ok';"
```
