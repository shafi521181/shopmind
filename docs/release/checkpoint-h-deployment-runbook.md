# Checkpoint H — Deployment Runbook

**DO NOT DEPLOY TO PRODUCTION without explicit approval.**  
This document prepares operators; it does not execute a release.

## Detected target shape

From `/infrastructure` examples (not a locked cloud vendor):

- nginx TLS reverse proxy (`infrastructure/nginx/shopmind.conf.example`)
- Laravel queue worker + scheduler systemd units
- Optional `docker-compose.prod.example.yml` (MySQL 8.4, Redis, Meilisearch, MinIO)
- `scripts/deploy-release.sh.example` gated by `CONFIRM=YES` for production

Local Windows/Laragon is **dev**, not the production OS assumption.

## Runtime requirements

| Component | Requirement |
|-----------|-------------|
| PHP | ^8.2 (Laravel 12) |
| Node | 24.x verified locally for builds (use LTS ≥20 in prod) |
| MySQL | 8.x |
| Redis | Required for queues/cache in prod templates |
| Process managers | php-fpm / `next start` or Node PM / static admin |

## Environment variables (categories only — no secret values)

- Laravel: `APP_KEY`, DB_*, `SANCTUM_STATEFUL_DOMAINS`, CORS origins, `CMS_REVALIDATE_SECRET`, payment webhook secrets, AI keys
- Storefront: API origin, `CMS_REVALIDATE_SECRET` match, app URL
- Admin: API base URL (no server secrets in `VITE_*`)

## Pre-flight checklist

1. `php artisan migrate --force` on staging first  
2. `php artisan config:cache route:cache view:cache`  
3. Queue workers + `schedule:run` timer active  
4. Storefront `npm ci && npm run build && next start`  
5. Admin `npm ci && npm run build` → nginx static root  
6. Health: `GET /api/v1/health` and `/api/v1/ready`  
7. SSL certificates + domain DNS  
8. Confirm payment providers remain **sandbox** until approved  
9. Logging to centralized store; rotate secrets out of logs  

## Health checks

- API: `/api/v1/health`, `/api/v1/ready` (no host/driver leakage — tested)
- Storefront: HTTP 200 on `/` and `/robots.txt`
- Admin: static index served behind auth network controls

## Explicit non-actions

- No production deploy from Checkpoint H  
- No `migrate:fresh`  
- No live payment flip in deploy script  
