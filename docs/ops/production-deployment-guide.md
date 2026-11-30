# Production Deployment Guide

## Target topology

```
Internet
   │
   ├─ https://www.example.com      → Nginx → Next.js (storefront :3000)
   ├─ https://admin.example.com    → Nginx → static admin/dist
   └─ https://api.example.com      → Nginx → Laravel (php-fpm or artisan serve behind proxy)
         │
         ├─ MySQL 8.4 (primary)
         ├─ Redis (cache, queue, session)
         ├─ Meilisearch (optional until indexed)
         └─ S3-compatible object storage (media)
```

Supporting process managers:

- `shopmind-queue.service` — `php artisan queue:work redis`
- `shopmind-scheduler.timer` — `schedule:run` every minute
- Storefront process (pm2/systemd) — `next start --port 3000`

## Prerequisites

1. DNS A/AAAA for `www`, `admin`, `api`.
2. TLS certificates (Let’s Encrypt or corporate PKI).
3. Secrets populated from `backend/.env.production.example` via vault/SSM — **not** git.
4. MySQL database created with `utf8mb4_unicode_ci`.
5. Redis reachable with AUTH if exposed beyond localhost.
6. Explicit written approval for the target environment (`staging` vs `production`).

## First-time API bootstrap

```bash
cd /var/www/shopmind/backend
cp /secure/path/shopmind-api.env .env   # from secrets manager
composer install --no-dev --optimize-autoloader
php artisan key:generate --force        # only if APP_KEY empty
php artisan migrate --force
php artisan db:seed --class=...         # only approved seeders
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link                # if using public disk temporarily
```

## Storefront

```bash
cd /var/www/shopmind/storefront
# Build-time env from storefront/.env.production.example
npm ci
npm run build
# start: npx next start --port 3000  (or process manager)
```

`NEXT_PUBLIC_INTEGRATION_MODE=live` and all `USE_*_FIXTURES=false`.

## Admin

```bash
cd /var/www/shopmind/admin
npm ci   # or npm install until package-lock exists
npm run build
# Serve admin/dist via Nginx root
```

## Nginx + TLS

Use `infrastructure/nginx/shopmind.conf.example`. Obtain certs, test config (`nginx -t`), reload.

## Workers

```bash
sudo cp infrastructure/systemd/shopmind-queue.service.example /etc/systemd/system/shopmind-queue.service
sudo cp infrastructure/systemd/shopmind-scheduler.service.example /etc/systemd/system/shopmind-scheduler.service
sudo cp infrastructure/systemd/shopmind-scheduler.timer.example /etc/systemd/system/shopmind-scheduler.timer
# Edit paths/user, then:
sudo systemctl daemon-reload
sudo systemctl enable --now shopmind-queue.service shopmind-scheduler.timer
```

## Releases (low downtime)

Use `infrastructure/scripts/deploy-release.sh.example`:

```bash
RELEASE_ENV=staging CONFIRM=YES ./deploy-release.sh.example
# Production:
RELEASE_ENV=production CONFIRM=YES ./deploy-release.sh.example
```

Maintenance mode wraps migrations. Expect brief API 503 during migrate.

## Rollback

1. Keep previous release directory or git tag.
2. `php artisan down`
3. Check out previous tag / restore previous `storefront/.next` and `admin/dist`.
4. Restore DB **only** if a migration is irreversible and backup was taken pre-migrate (see backup guide).
5. `php artisan config:cache && php artisan up`
6. `php artisan queue:restart`

## Payments

Leave `PAYMENT_PROVIDER=sandbox` and `SSLCOMMERZ_SANDBOX=true` until:

1. Credentials verified in provider console  
2. Webhook signature tests pass in staging  
3. Release manager signs go-live checklist item 39  

## Post-deploy smoke

Follow `release-checklist.md` items 33–46 against **staging** first.
