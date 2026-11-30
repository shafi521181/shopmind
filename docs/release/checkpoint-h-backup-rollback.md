# Checkpoint H — Backup & Rollback

**Never test destructive restore against production data.**

## Database backup

Example: `infrastructure/scripts/backup-mysql.sh.example`

```bash
# Logical dump (staging/safe env)
DB_NAME=... DB_USER=... DB_PASS=... ./backup-mysql.sh.example
# Produces gzipped mysqldump with --single-transaction
```

Retention: default 14 days in example script.

## Media / object storage

- Local `storage/app` or MinIO/S3 per environment.
- Backup object bucket separately from MySQL; document bucket name in ops runbook (no secrets here).

## Restore procedure (staging only)

1. Put application in maintenance (`php artisan down`).  
2. Restore MySQL from chosen `.sql.gz` into a **non-prod** database.  
3. Sync media from backup prefix.  
4. `php artisan migrate --force` only if backup is behind migrations — prefer restore + migrate forward.  
5. `php artisan config:cache` / queue restart.  
6. Smoke health + login + one catalog page + one CMS published page.  
7. `php artisan up`.

**Tested restore in H:** Not executed (no safe isolated restore target asserted). Procedure documented from infrastructure examples.

## CMS rollback

Application-level: CMS revision rollback restores section snapshot (Feature-tested). Prefer CMS rollback for content mistakes; DB restore for catastrophic failure.

## Deployment rollback

1. Keep prior storefront `.next` / admin `dist` artifact.  
2. Re-point process manager to previous release directory.  
3. Reverse migrate only with explicit DBA approval (prefer forward fixes).  
4. Re-run health checks.

## Migration safety

- Additive migrations preferred.  
- `migrate:fresh` forbidden on shared/prod data.
