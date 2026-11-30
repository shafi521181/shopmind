# Operational Runbook

## Daily checks

1. `GET /api/v1/health` → `data.status=ok`  
2. `GET /api/v1/ready` → database check healthy  
3. Queue workers running (`systemctl status shopmind-queue`)  
4. Scheduler timer active  
5. Disk on MySQL + backup volume  
6. Failed jobs table / Horizon-equivalent metric  

## Common procedures

### Deploy release

See `production-deployment-guide.md`. Gate: `CONFIRM=YES` for production.

### Clear application cache

```bash
php artisan cache:clear
php artisan config:cache
php artisan route:cache
```

### Restart queues after code deploy

```bash
php artisan queue:restart
```

### Reindex search (when Meilisearch enabled)

```bash
# Only after SCOUT_DRIVER/meilisearch configured
php artisan scout:import "App\Models\Product"   # if Scout import configured
```

### Rotate API / webhook secrets

1. Generate new secret in vault  
2. Dual-accept old+new during cutover if provider supports  
3. Update `.env`, `config:cache`, restart php-fpm/queue  
4. Revoke old secret  

### Disable live payments immediately

```env
PAYMENT_PROVIDER=sandbox
SSLCOMMERZ_SANDBOX=true
```

Then `config:cache` + `queue:restart`. Prefer COD/sandbox only until incident clears.

### Staff lockout / suspend

Use admin Staff directory (requires `settings`/`staff` permissions) or DB-assisted suspend via approved governance APIs — never raw password resets in production without audit.

## Log locations

| Component | Where |
|-----------|--------|
| Laravel | `storage/logs/laravel.log` (or syslog) |
| Nginx | `/var/log/nginx/*.log` |
| Queue | journalctl -u shopmind-queue |
| Next.js | process manager stdout |

Redact: never paste card numbers, OTP, or raw webhook bodies with PII into tickets.
