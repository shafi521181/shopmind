# Checkpoint K — Database & Migrations

**Never run `migrate:fresh` on shared/production data. No production migrations executed in K.**

## Inventory

- Path: `backend/database/migrations/`  
- Count verified at Checkpoint K: **29** PHP migration files (additive history).  
- Engine target: **MySQL 8.x** (`DB_CONNECTION=mysql`).

## Safety properties

| Topic | Guidance |
|-------|----------|
| Ordering | Timestamped Laravel migrations — run in sequence |
| Indexes / FKs | Covered by Feature schema integrity tests |
| Seeders | CMS homepage seed remains **draft**; do not auto-publish |
| Idempotency | Prefer additive schema; avoid destructive down() in prod |
| Rollback | Prefer forward-fix; reverse migrate only with DBA approval |
| Money | Integer minor units (schema integrity tests) |

## Safe migration plan (staging → production)

1. Snapshot / backup database.  
2. Deploy code that contains pending migrations.  
3. `php artisan migrate --force` on staging; smoke CMS + commerce.  
4. Same on production during maintenance window (`artisan down`).  
5. `php artisan migrate:status` confirm.  
6. Never `migrate:fresh` / `db:wipe`.

## Gate status

**Implemented** migration set + Feature coverage.  
**Prepared** plan.  
**Not executed** against production. Local Feature suites use existing Laragon DB.
