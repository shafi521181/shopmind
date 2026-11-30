# ShopMind AI

Premium AI-first, single-vendor eCommerce platform.

**Philosophy:** Less browsing. Better decisions. Faster shopping.

## Workspace apps

| App | Folder | Local URL |
|-----|--------|-----------|
| Storefront | `storefront/` | http://127.0.0.1:3000 |
| Admin | `admin/` | http://127.0.0.1:5174 |
| API | `backend/` | http://127.0.0.1:8000 |
| Health | | http://127.0.0.1:8000/api/v1/health |

Design source of truth (immutable): `Design/`  
Architecture: `docs/architecture/`  
Operations handoff: `docs/ops/`  
QA reports: `docs/testing/`  
Infrastructure examples: `infrastructure/`

## Quick start (Windows / Laragon)

```powershell
Set-Location -LiteralPath "E:\laragon\www\ShopMind AI"

# Terminal 1 — API
Set-Location backend
php artisan serve --host=127.0.0.1 --port=8000

# Terminal 2 — Storefront
Set-Location ..\storefront
npm run dev

# Terminal 3 — Admin
Set-Location ..\admin
npm run dev
```

Open the Cursor workspace file: `ShopMind-AI.code-workspace`.

## Environment files

| App | Example | Secrets allowed? |
|-----|---------|------------------|
| Storefront | `storefront/.env.example` / `.env.production.example` | **No** — public `NEXT_PUBLIC_*` only |
| Admin | `admin/.env.example` / `.env.production.example` | **No** — public `VITE_*` only |
| Backend | `backend/.env.example` / `.env.production.example` | **Yes** — DB, AI, payments, storage |

## Current status

**Phases 01–30 complete** (through production handoff documentation).

- Storefront, admin, and Laravel API are integrated with hybrid/live adapters.
- CI workflow: `.github/workflows/ci.yml` (tests only — **no auto production deploy**).
- **Production go-live with live payments is NOT claimed.** Keep `PAYMENT_PROVIDER=sandbox` until credentials and release checklist sign-off exist.
- Ops guides: `docs/ops/README.md`
- Release blockers: `docs/testing/release-blockers.md`

## Docs (start here)

- `docs/ops/phase-30-handoff.md` — production handoff master
- `docs/ops/release-checklist.md` — staging/production verification
- `docs/architecture/system-overview.md`
- `docs/architecture/api-conventions.md`
- `docs/architecture/development-environments.md`
