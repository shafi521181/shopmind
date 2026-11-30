# P1 architecture audit

Measured on 2026-11-19 against the local ShopMind tree. Dataset counts are `DB::table()->count()` and include soft-deleted rows.

## Runtime

- PHP 8.3.30, Zend OPcache was commented out in `E:\laragon\bin\php\php-8.3.30-Win32-vs16-x64\php.ini` when the baseline started.
- MySQL 8.4.3 on port 3306.
- API was being served by `php artisan serve` on `127.0.0.1:8000`. That SAPI is a single-worker development server.
- Laragon Apache 2.4.66 uses `mod_php` (`php8apache2_4.dll`) and the Windows threaded MPM. PHP-FPM is not what this machine runs.
- Redis: no `redis` PHP extension, no `predis` package, `redis-server` was not running. `CACHE_STORE=database`, `SESSION_DRIVER=database`, `QUEUE_CONNECTION=database`.

## Request path

Staff routes use `auth:sanctum`, `account.active`, and `staff:<permission>`. The admin SPA sends a bearer token. CORS allows the storefront (`3000`) and admin (`5174`) origins.

`User::hasPermission` checks the staff-role enum first. It loads `roles.permissions` only when the enum does not already grant the permission, and the loaded relation stays on the user for the rest of the request.

## Why the tables felt slow

SQL was not the admin-table bottleneck on this dataset.

| Signal | Result |
| --- | --- |
| Warm SQL on staff lists | 3–38 ms, 3–10 queries (analytics 27 queries / 35 ms) |
| Warm HTTP on `php artisan serve` | about 215–250 ms once MySQL was warm; 600–1,700 ms while the buffer pool was still cold in the same run |
| 20 concurrent product requests on artisan serve | 4,841 ms wall, all 200. About 20 times one request |

The single worker serialized requests. Each request also paid a full PHP bootstrap because OPcache was off in that process.

## Admin client

`admin/src/hooks/useServerTable.ts` already debounces search by 320 ms, aborts the previous request, and writes the query to the URL. Product, category, brand, and attribute pages use it. React `StrictMode` in `main.tsx` double-invokes effects in development, so some reference requests appear twice in dev. The products list request itself fired once.

## Prior reports

M3, M6, M7, and M8 already showed SQL in the tens of milliseconds and multi-second HTTP on `php artisan serve`. This audit measured that again instead of treating those reports as the result.
