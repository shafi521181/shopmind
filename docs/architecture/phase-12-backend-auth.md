# Phase 12 — Laravel Backend Foundation & Authentication

**Date:** 2026-11-16  
**App:** `backend/` (Laravel 12 + Sanctum)

## Delivered

- Versioned API under `/api/v1` with consistent `{ data }` / `{ message, errors?, code? }` envelopes
- Form Requests for auth mutations; domain exceptions for suspension / OTP / portal mismatch
- Sanctum SPA cookie auth for storefront + admin (CSRF, CORS allowlist, session regenerate)
- Customer registration/login/logout, password reset, email verification, session validation
- Session revoke-others / revoke-all via `session_version` + DB session / token cleanup
- Staff vs customer middleware + `UserPolicy` / permission foundation (`StaffRole`)
- OTP adapter (`null` | `log` | `twilio`) — only when configured; codes hashed in cache
- Rate limiters: `login`, `auth`, `otp`
- Correlation ID middleware (`X-Correlation-ID`)
- `/health` (no infra leak) + `/ready` (database ok/unavailable only)
- Feature tests + `backend/docs/authentication-architecture.md`

## Manual verification

```bash
cd backend
php artisan migrate
php artisan db:seed
php artisan test
php artisan serve
```

1. `GET http://127.0.0.1:8000/api/v1/health` → `status: ok`, no driver names  
2. `GET /sanctum/csrf-cookie` from storefront origin, then `POST /api/v1/auth/login` with cookies  
3. Seeded `customer@shopmind.local` / `admin@shopmind.local` password `Password1`

## Verification (2026-11-16)

- `php artisan migrate` — pass  
- `php artisan db:seed` — pass  
- `php artisan test` — 18 passed (72 assertions)  
- `php artisan route:list --path=api/v1` — 16 auth/health routes registered  

## STOP

Phase 12 complete. Do not start catalog/commerce API modules from this deliverable.
