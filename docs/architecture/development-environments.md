# Development Environments (Windows / Laragon)

## Observed local toolchain (Phase 01 check)

| Tool | Status |
|------|--------|
| Windows 10/11 | OK |
| PHP 8.3.30 | OK |
| Composer 2.9.8 | OK |
| Node.js 24.15.0 / npm 11.12.1 | OK |
| MySQL 8.4.3 (Laragon) | Installed; start service in Laragon |
| Redis (Laragon package) | Present; PHP `redis` extension missing |
| Meilisearch | Not installed |
| Docker | Not installed |
| Git | OK |

## Ports

| Service | URL |
|---------|-----|
| Storefront | http://127.0.0.1:3000 |
| Admin | http://127.0.0.1:5174 |
| Backend API | http://127.0.0.1:8000 |
| Health | http://127.0.0.1:8000/api/v1/health |
| Framework up | http://127.0.0.1:8000/up |

## Exact local commands

Open **PowerShell** in the project root:

```powershell
Set-Location -LiteralPath "E:\laragon\www\ShopMind AI"
```

### 1) Backend

```powershell
Set-Location -LiteralPath "E:\laragon\www\ShopMind AI\backend"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
# If MySQL is running in Laragon:
# set DB_CONNECTION=mysql, DB_DATABASE=shopmind_ai, then:
# & "E:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe" -u root -e "CREATE DATABASE IF NOT EXISTS shopmind_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
# If MySQL is down, keep DB_CONNECTION=sqlite (default local .env from scaffold).
php artisan key:generate
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

### 2) Storefront

```powershell
Set-Location -LiteralPath "E:\laragon\www\ShopMind AI\storefront"
Copy-Item .env.example .env.local -ErrorAction SilentlyContinue
npm install
npm run dev
```

### 3) Admin

```powershell
Set-Location -LiteralPath "E:\laragon\www\ShopMind AI\admin"
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm install
npm run dev
```

## CORS / auth notes

- Backend CORS allowlists storefront + admin origins with credentials.
- Sanctum stateful domains include local storefront/admin hosts.
- Do not set `allowed_origins` to `*` while `supports_credentials` is true.
- Auth routes are not fully implemented in Phase 01; architecture is documented in `backend/docs/authentication-architecture.md`.

## Cache / queue locally

Until PHP Redis extension is enabled:

- `CACHE_STORE=database`
- `QUEUE_CONNECTION=database`
