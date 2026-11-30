# Database Backup & Restore Guide

**Authority:** MySQL 8.4 is the transactional source of truth.  
**Never** restore over production without incident-commander authorization and a freeze on writes.

## Backup (logical)

Example script: `infrastructure/scripts/backup-mysql.sh.example`

```bash
export DB_HOST=127.0.0.1 DB_USER=shopmind DB_PASS='…' DB_NAME=shopmind_ai
export BACKUP_DIR=/var/backups/shopmind
bash infrastructure/scripts/backup-mysql.sh.example
```

Requirements:

- `--single-transaction` for InnoDB consistency  
- Compress + offsite copy (S3)  
- Retention policy (default example: 14 days local)

## Pre-migration backup

Always take a named backup **before** `php artisan migrate --force` on staging/production.

## Restore (staging drill)

```bash
# 1) Stop writers (maintenance mode / scale queue to 0)
php artisan down

# 2) Restore
gunzip -c shopmind_YYYYMMDD.sql.gz | mysql -h … -u … -p shopmind_ai

# 3) Clear caches
php artisan config:cache
php artisan queue:restart
php artisan up
```

## Point-in-time

If using managed MySQL (RDS/Aurora/Cloud SQL), prefer provider PITR snapshots for production RPO. Document RPO/RTO with the hoster:

| Objective | Suggested starting target |
|-----------|---------------------------|
| RPO | ≤ 24h (daily backups) / ≤ 15m (PITR) |
| RTO | ≤ 2h for full restore drill |

## What backups do not cover

- Object storage media (backup bucket versioning separately)  
- Meilisearch indexes (rebuild via Scout import)  
- Redis ephemeral cache (safe to flush)

## Verification

Quarterly restore drill to a disposable database; record date in ops calendar.
