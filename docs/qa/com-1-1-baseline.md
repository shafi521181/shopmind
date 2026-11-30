# COM-1.1 baseline health

Date: 2026-11-20. No credentials were changed. The database was not reset or reseeded. Redis was not installed.

| Check | Result | Evidence |
| --- | --- | --- |
| API health | PASS | `GET http://127.0.0.1:8001/api/v1/health` HTTP 200 |
| Laravel `/up` | PASS | HTTP 200 |
| MySQL | PASS | MySQL 8.4.3, database `shopmind ai`, connection `mysql` at `127.0.0.1:3306` |
| Storefront | PASS | `http://127.0.0.1:3000/` HTTP 200. Cold first response was about 24s |
| Admin | PASS | `http://127.0.0.1:5174/` HTTP 200 in about 19 ms |
| Migrations | PASS | `php artisan migrate:status --pending` reported no pending migrations |
| Queue | PASS | `QUEUE_CONNECTION=database`. Not Redis |
| Cache | PASS | `CACHE_STORE=database` |
| Session | PASS | `SESSION_DRIVER=database`, `SESSION_DOMAIN=null`, cookie name `shopmind-ai-session` |
| Storage | PASS | `storage/logs` and `storage/framework/cache` writable |
| `Env::disablePutenv()` | PASS | Still the first statement in `backend/bootstrap/app.php`, before `Application::configure`. `getenv('DB_CONNECTION')` is false after bootstrap |
| API port | PASS | Apache httpd 2.4.66, pid 23536, listens on `127.0.0.1:8001`. Port 8000 was not substituted |

## Versions recorded

- PHP 8.3.30 ZTS, OPcache enabled for CLI
- Laravel 12.72.0 (`php artisan about`: local, debug on, timezone UTC, locale `en`)
- Composer 2.9.8
- Node v24.15.0, npm 11.12.1
- Next.js storefront 15.5.29
- `APP_URL` in `backend/.env` remains `http://127.0.0.1:8000`. Admin and storefront API bases stay on port 8001. Config, events, and routes are not cached. Views are cached.

## Not changed

`DB_USERNAME` is `root` with an empty local password. That value was not printed elsewhere and was not modified. SSLCommerz and bKash were not activated.
