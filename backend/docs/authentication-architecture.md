# Backend Authentication Architecture

**Phase:** 12 (implemented)  
**Strategy:** Laravel Sanctum **SPA cookie sessions** for first-party Next.js storefront and Vite React admin, with CSRF protection.

## Why Sanctum SPA cookies

| Concern | Choice |
|---------|--------|
| Storefront + admin are first-party SPAs | Stateful cookies on allowlisted origins |
| XSS token theft | Prefer httpOnly session cookies over Bearer tokens in JS storage |
| CSRF | `GET /sanctum/csrf-cookie` + `X-XSRF-TOKEN` on mutating calls |
| Guest checkout | Remains available without login (commerce phases) |
| Staff RBAC | Server Policies / `staff` middleware — UI hiding is not authorization |

Personal access tokens remain available via Sanctum for future machine clients; Phase 12 primary path is session cookies.

## Identity boundaries

| Actor | `users.type` | Access |
|-------|--------------|--------|
| Customer | `customer` | Storefront; `/api/v1/customer/*` |
| Staff | `staff` + `staff_role` | Admin; `/api/v1/staff/*` requiring permissions |

Public `POST /api/v1/auth/register` creates **customers only**. Staff are seeded / provisioned server-side.

### Account status

| Status | Behavior |
|--------|----------|
| `active` | May authenticate |
| `pending` | May authenticate (email verification still enforced on `verified` routes) |
| `suspended` | Login rejected (`403 account_suspended`); sessions revoked via `session_version` |

## Session lifecycle

1. SPA calls `GET /sanctum/csrf-cookie`
2. `POST /api/v1/auth/login` or `/register` → session regenerated, `session_version` stored in session
3. `GET /api/v1/auth/user` validates session
4. `POST /api/v1/auth/logout` invalidates session
5. `POST /api/v1/auth/sessions/revoke-others` / `revoke-all` bumps `session_version`, deletes DB sessions + Sanctum tokens

Middleware `account.active` rejects suspended users and mismatched `session_version` (revoked sessions).

## Endpoints (`/api/v1`)

| Method | Path | Auth |
|--------|------|------|
| GET | `/health` | Public liveness (no infra leakage) |
| GET | `/ready` | Public readiness (`database: ok\|unavailable`) |
| POST | `/auth/register` | Public (customer) |
| POST | `/auth/login` | Public (`portal=customer\|staff` optional) |
| POST | `/auth/logout` | Sanctum |
| GET | `/auth/user` | Sanctum |
| POST | `/auth/forgot-password` | Public |
| POST | `/auth/reset-password` | Public |
| GET | `/auth/email/verify/{id}/{hash}` | Signed |
| POST | `/auth/email/verification-notification` | Sanctum |
| POST | `/auth/sessions/revoke-others` | Sanctum |
| POST | `/auth/sessions/revoke-all` | Sanctum |
| POST | `/auth/otp/request` | Public (503 if OTP disabled) |
| POST | `/auth/otp/verify` | Public / authenticated for phone verify |
| GET | `/customer/ping` | Customer |
| GET | `/staff/ping` | Staff + `admin.access` |

## OTP

- Disabled by default (`OTP_ENABLED=false`)
- Providers: `null` (default), `log` (non-production only), `twilio` (when credentials set)
- Codes stored hashed in cache only; never in DB plaintext

## Rate limits

| Limiter | Rule |
|---------|------|
| `login` | 5/min per email+IP (+ action-level lockout) |
| `auth` | 10/min per IP (register / password) |
| `otp` | 3/min per IP+phone |

## CORS / cookies (production)

- Allowlist `FRONTEND_URL` + `ADMIN_URL` only; `supports_credentials=true`
- `SESSION_SECURE_COOKIE=true` on HTTPS
- `SESSION_HTTP_ONLY=true`
- `SESSION_SAME_SITE=lax` (or `none` + secure if true cross-site)

## Correlation IDs

`AssignCorrelationId` middleware sets/echoes `X-Correlation-ID` and adds it to the log context.

## Password hashing

Laravel `hashed` cast (bcrypt by default). `BCRYPT_ROUNDS` from env (12 local/prod recommendation).
