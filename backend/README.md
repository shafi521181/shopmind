# ShopMind AI — Backend API

Laravel 12 JSON API for the ShopMind AI storefront and admin.

## Phase 12 — Auth foundation

- Versioned routes: `/api/v1`
- Sanctum SPA cookie authentication (CSRF via `/sanctum/csrf-cookie`)
- Customer + staff identity boundaries, policies, rate limits
- Optional mobile OTP adapters (`null` / `log` / `twilio`)
- Docs: [docs/authentication-architecture.md](docs/authentication-architecture.md)

## Local setup

```bash
cp .env.example .env   # if needed
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan serve
```

Demo users (password `Password1`):

- `customer@shopmind.local`
- `admin@shopmind.local`

## Tests

```bash
php artisan test
```

## Health

- `GET /api/v1/health` — liveness
- `GET /api/v1/ready` — readiness (database ok/unavailable only)
