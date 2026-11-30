# Checkpoint K — Domain & SSL Preparation

**No live DNS changes. No certificate provisioning performed.**

## Target shape (from `infrastructure/nginx/shopmind.conf.example`)

| Host | Role |
|------|------|
| `www.example.com` / apex | Next.js storefront (`upstream :3000`) |
| `admin.example.com` | Admin SPA static (`admin/dist`) |
| `api.example.com` | Laravel API (`upstream :8000` or php-fpm) |

HTTP → HTTPS **301** redirect for all three names.

## Required records (operator)

1. A/AAAA (or CNAME) for `www`, apex, `admin`, `api`.  
2. TLS certificates (e.g. Let’s Encrypt) per hostname.  
3. Reverse proxy headers: `X-Forwarded-Proto`, `Host`, `X-Real-IP`.  
4. Cookie domain: `SESSION_DOMAIN=.example.com` when sharing auth cookies.  
5. CORS: exact `FRONTEND_URL` + `ADMIN_URL` origins.  
6. Sanctum: `SANCTUM_STATEFUL_DOMAINS` without schemes.

## Security headers (example nginx)

- `X-Content-Type-Options: nosniff`  
- `Referrer-Policy: strict-origin-when-cross-origin`  
- `X-Frame-Options: DENY` (API/admin)  
- HSTS: **Prepared** — add `Strict-Transport-Security` only after HTTPS verified on all hosts  
- CSP: **Not fully defined** in nginx example — treat as follow-up hardening

## Cookie security

| Setting | Production |
|---------|------------|
| `SESSION_SECURE_COOKIE` | `true` |
| `SESSION_HTTP_ONLY` | `true` |
| `SESSION_SAME_SITE` | `lax` (or `none`+secure if required) |
| `SESSION_ENCRYPT` | `true` recommended |

## Gate status

**Prepared** (example nginx + env templates).  
**BLOCKED** for cutover — no production domains/certs verified in this checkpoint. Local remains HTTP Laragon.
