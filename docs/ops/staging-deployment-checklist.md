# Staging Deployment Checklist (INFRA-DEPLOY-VERIFY)

**Mode:** Manual ops guide — does **not** execute deploy.  
**Public launch:** NOT READY until separate REL-FINAL.

## Architecture

| Tier | Runtime | Public host (example) |
| --- | --- | --- |
| API | Laravel php-fpm / `:8000` behind nginx | `https://api.staging.example.com` |
| Storefront | Next.js `next start` | `https://www.staging.example.com` |
| Admin | Vite static build | `https://admin.staging.example.com` |
| Data | Isolated MySQL `shopmind_staging` + Redis | Private network only |

## APP_URL port note

Local Sanctum defaults / nginx example use API **:8000**. ShopMind browser acceptance often used **:8001**. Staging must publish **one** HTTPS `APP_URL` and align `FRONTEND_URL`, `ADMIN_URL`, `SANCTUM_STATEFUL_DOMAINS`, and provider callback panels to that origin — never mix ports.

## Before first staging boot

1. DNS A/AAAA for api/www/admin staging names  
2. TLS certificates (HTTP-01 or DNS-01)  
3. `docker compose -f infrastructure/docker-compose.staging.example.yml` (adapted) — **new volumes**, not prod  
4. Staging-only secrets in server env / vault (never `NEXT_PUBLIC_*` / `VITE_*` secrets)  
5. `SESSION_SECURE_COOKIE=true`, `SESSION_DOMAIN` for staging parent if needed  
6. CORS allowlist = staging storefront + admin only (`supports_credentials`, no `*`)  
7. Lock Laravel trusted proxies to nginx IPs  
8. Keep all `*_LIVE_CALLS_AUTHORIZED` / `MAIL_LIVE_SENDS_AUTHORIZED` / CRM live send flags **false**

## Database & fixtures

- Migrate **only** `shopmind_staging`  
- Seed disposable catalog / staff / customers / inventory  
- **Never** `migrate:fresh` on shared Laragon/production MySQL  
- No copies of real customer PII without scrubbing  

## Processes

- `queue:work redis --tries=3 --max-time=3600` (systemd example)  
- Single host `schedule:run` every minute (leader)  
- `queue:restart` after release  
- Nightly `backup-mysql.sh` → restore drill into a second disposable DB  

## Provider callbacks (HTTPS only)

Register after TLS is live; do not authorize outbound live calls until PAY/SHIP sandbox E2E:

- SSLCommerz IPN + success/fail/cancel  
- bKash callback  
- Pathao / Steadfast shipping webhooks  
- Meta CRM hub verify (if testing social later)  

## Smoke (after deploy)

```bash
curl -fsS https://api.staging.example.com/api/v1/health
curl -fsS https://api.staging.example.com/api/v1/ready
# Staff: GET /api/v1/staff/infra/staging-readiness — staging_verified_claim must be false until witnessed
```

## Verification claims

| Claim | Rule |
| --- | --- |
| CODE_READY | In-repo examples + config shape |
| CONFIG_REQUIRED | Needs staging env values / DNS / TLS |
| STAGING_VERIFIED | Only after witnessed staging evidence in a future report |
| PRODUCTION_VERIFIED | Never from staging alone |

**This document does not mark STAGING_VERIFIED.**
