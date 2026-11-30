# Checkpoint K — Backup & Recovery

**No destructive restore against production. No production backup job executed in K.**

## Database

| Item | Detail |
|------|--------|
| Script example | `infrastructure/scripts/backup-mysql.sh.example` |
| Method | `mysqldump --single-transaction` + gzip |
| Retention (example) | 14 days |
| Offsite | Operator must copy dumps off-box |

## Media / object storage

- Backup S3/MinIO bucket independently of MySQL.  
- Document bucket name in ops inventory (no secrets in git).

## Application rollback

1. Keep previous release directory (storefront `.next`, admin `dist`, backend release).  
2. Re-point process manager / symlink.  
3. Prefer forward DB fixes; reverse migrate only with DBA approval.  
4. CMS content mistakes: prefer CMS revision rollback (Feature-tested).

## Restore drill (staging only)

1. `artisan down`  
2. Restore dump into **non-prod** DB  
3. Sync media  
4. Migrate forward if needed  
5. Smoke health + login + catalog + published CMS page  
6. `artisan up`  

**Restore tested in K:** No — no isolated restore target asserted.

## Gate status

**Prepared** (scripts + Checkpoint H procedures).  
**PASS** as documentation readiness.  
**NOT TESTED** restore execution.
