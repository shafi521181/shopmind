# Checkpoint K — Production Deployment Runbook

**DO NOT EXECUTE against production without explicit approval.**  
This runbook is preparation only. Local Windows/Laragon ≠ production OS.

## Verified architecture target

```
Internet → nginx (TLS)
  ├─ www / apex     → Next.js `next start` (:3000)
  ├─ admin          → static `admin/dist`
  └─ api            → Laravel (php-fpm or artisan serve behind proxy)
Supporting: MySQL 8.4, Redis 7, optional Meilisearch + MinIO
Process: systemd queue worker + schedule timer (examples in /infrastructure)
```

## 1. Pre-deployment backup

```bash
# On DB host / bastion (adapt credentials via env — do not embed secrets)
DB_NAME=shopmind_ai DB_USER=… ./infrastructure/scripts/backup-mysql.sh.example
# Snapshot object storage / confirm previous release artifact retained
```

## 2. Environment validation

```bash
php infrastructure/scripts/validate-production-config.php \
  --env-file=/var/www/shopmind/backend/.env \
  --storefront-env=/var/www/shopmind/storefront/.env \
  --admin-env=/var/www/shopmind/admin/.env \
  --strict
# Expect RESULT: PASS before continuing
```

## 3. Dependency installation

```bash
cd /var/www/shopmind/backend && composer install --no-dev --optimize-autoloader
cd /var/www/shopmind/storefront && npm ci
cd /var/www/shopmind/admin && npm ci
```

## 4. Build artifacts

```bash
cd /var/www/shopmind/storefront && npm run build
cd /var/www/shopmind/admin && npm run build
```

## 5. Database migrations

```bash
cd /var/www/shopmind/backend
php artisan down --render="errors::503" --retry=60 || true
php artisan migrate --force
# NEVER migrate:fresh
```

## 6. Queue / scheduler

- Enable `shopmind-queue.service` (redis worker).  
- Enable `shopmind-scheduler.timer` **or** cron `* * * * * php artisan schedule:run`.  
- `php artisan queue:restart`

## 7. Laravel runtime

```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan storage:link || true
php artisan up
# php-fpm reload / restart API upstream
```

## 8. Next.js runtime

```bash
# pm2 / systemd unit for: npx next start --port 3000
# Ensure CMS_REVALIDATE_SECRET in storefront runtime env
```

## 9. Admin assets

- nginx `root` → `admin/dist` (already built).  
- Rebuild required when `VITE_*` URLs change.

## 10–11. Reverse proxy & SSL

- Apply `infrastructure/nginx/shopmind.conf.example` with real hostnames/certs.  
- Verify HTTP→HTTPS redirects and `X-Forwarded-Proto`.

## 12. Health checks

```bash
curl -fsS https://api.example.com/api/v1/health
curl -fsS https://api.example.com/api/v1/ready
curl -fsSI https://www.example.com/
curl -fsSI https://admin.example.com/
```

## 13. Smoke tests

- Home, shop, PDP, cart, checkout page load  
- Admin login (staff)  
- Publish CMS draft on staging only — confirm revalidate 200  
- Payment remains **sandbox** unless separately approved

## 14. Monitoring

- Attach log shipping; alert on ready probe + failed jobs  
- Confirm webhook and AI error rates

## 15. Rollback

1. `artisan down`  
2. Re-point releases to previous artifact  
3. Restore DB only if schema/data corruption (staging-tested procedure)  
4. `queue:restart` + health checks + `artisan up`

## Explicit non-actions

- No production deploy from Checkpoint K  
- No live payment flip  
- No DNS/cert changes without authorization  
