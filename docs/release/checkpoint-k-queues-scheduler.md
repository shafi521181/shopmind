# Checkpoint K — Queues & Scheduler

## Queue

| Item | Verified |
|------|----------|
| Default local | `QUEUE_CONNECTION=database` |
| Production template | `QUEUE_CONNECTION=redis` |
| Jobs | `ProcessCmsPublicationSchedulesJob`, `ProcessCatalogBulkUpdateJob` |
| Worker example | `infrastructure/systemd/shopmind-queue.service.example` — `queue:work redis --tries=3 --max-time=3600` |
| Restart on deploy | `php artisan queue:restart` in deploy example |
| Failed jobs prune | `queue:prune-failed --hours=168` daily 03:15 |

**Hosting note:** Examples assume Linux systemd. Windows/Laragon is **dev only**. Do not assume Supervisor/Docker until the target host is chosen — compose/systemd are blueprints.

## Scheduler

| Schedule | Frequency |
|----------|-----------|
| `cms:process-schedules` | every minute, `withoutOverlapping` |
| `queue:prune-failed` | daily 03:15 |
| `model:prune` | daily 03:30 |

Requires either:

- systemd timer (`shopmind-scheduler.timer.example`) running `schedule:run`, or  
- cron: `* * * * * php /var/www/shopmind/backend/artisan schedule:run`

## Production readiness checklist

1. Redis reachable; `QUEUE_CONNECTION=redis`.  
2. One+ queue workers under process supervision.  
3. Scheduler timer/cron active.  
4. Alert on failed job growth.  
5. Verify CMS scheduled publish on staging.

## Gate status

**Implemented** in Laravel.  
**Prepared** systemd examples.  
**NOT TESTED** on a production OS host in Checkpoint K.
