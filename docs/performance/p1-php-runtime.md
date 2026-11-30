# P1 PHP runtime

## What was slow

`php artisan serve` handles one request at a time. Twenty overlapping product-list requests took 4,841 ms, which is the sum of the individual requests. OPcache was disabled, so every request compiled PHP again. SQL stayed under 40 ms.

PHP-FPM is not the Windows setup Laragon ships. The local multi-worker server already installed is Apache 2.4.66 with `mod_php`.

## What changed

OPcache is enabled in the Laragon PHP ini (`zend_extension=opcache`, `opcache.enable=1`, `opcache.enable_cli=1`, `memory_consumption=256`, `max_accelerated_files=20000`, `validate_timestamps=1`, `revalidate_freq=0`). Timestamp checks stay on, so local file edits are picked up.

Apache vhost, local machine only, not in the git repo:

`E:\laragon\etc\apache2\alias\shopmind-api.conf`

- Listen `127.0.0.1:8001`
- Document root `E:/laragon/www/ShopMind AI/backend/public`
- `AllowOverride All` so `public/.htaccess` runs

Laragon’s Apache is not the Windows service named `Apache2.4`. `httpd -k restart` fails with AH00436. Restart by stopping the running `httpd.exe` processes and starting:

`E:\laragon\bin\apache\httpd-2.4.66-260223-Win64-VS18\bin\httpd.exe -d E:/laragon/bin/apache/httpd-2.4.66-260223-Win64-VS18`

Smoke after restart: `GET http://127.0.0.1:8001/up` and `GET http://127.0.0.1:8001/api/v1/health` both returned 200.

## How to run the local API

1. Start Laragon MySQL and Apache.
2. Confirm `http://127.0.0.1:8001/api/v1/health` returns `status: ok`.
3. Admin: `admin/.env` uses `VITE_API_BASE_URL=http://127.0.0.1:8001/api/v1` and `VITE_API_ORIGIN=http://127.0.0.1:8001`. Restart `npm run dev` in `admin` (port 5174).
4. Storefront: `storefront/.env.local` uses the same origin on port 8001. Restart `npm run dev` in `storefront`.
5. Leave `php artisan serve` on port 8000 only when you want the single-worker server. It is the slow option.

Production deploy config was not changed.

## Server-only comparison

`backend/storage/app/p1-apache.json` is the same benchmark against port 8001 before the query-shape edits. Warm product-list p50 fell from 969 ms to 59 ms, and 20-wide wall time fell from 4,841 ms to 236 ms. The later code-change run is in `p1-after.json` and is the same shape. See `p1-final-report.md` for the table.

During the full 20-wide benchmark, 6 of 20 (Apache-only run) and 8 of 20 (after-code run) returned 401. A later isolated burst of 20 authenticated product requests returned 200 for every request, twice. The 401s were not reproduced outside the long benchmark. They are recorded, not treated as fixed by a code change.
