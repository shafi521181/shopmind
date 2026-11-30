# Checkpoint I — Test Environment

**Date:** 2026-11-17  
**Purpose:** Reproducible Playwright + runtime verification without colliding with developer `next:dev`.

## Services (local Laragon)

| Service | Endpoint | Status at I start |
|---------|----------|-------------------|
| Laravel API | `http://127.0.0.1:8000` | Health/ready **200**, DB check **ok** |
| Admin Vite | `http://127.0.0.1:5174` | Listening (not required for storefront E2E) |
| Storefront | **Playwright target `http://127.0.0.1:3011`** via `next start` | Isolated from `:3000` |

## Critical finding before fixes

Ports **3000** and **3010** held stale/corrupted Next processes after Checkpoint H mixed `next build` and `next:dev` on the same `.next` directory.

Symptoms:

- `Cannot find module './####.js'` (webpack chunks)
- React Client Manifest `SegmentViewNode` errors
- `/sitemap.xml` **500**
- Route timeouts / aborts under parallel Playwright load

**Classification:** C (server startup/shutdown) + D (resource contention) — not primarily application route logic.

## Isolation rules (Checkpoint I)

1. Stop listeners on 3000/3010 before acceptance runs.  
2. `Remove-Item -Recurse .next` then `npx next build`.  
3. Playwright defaults to **port 3011**, `webServer: npx next start`, `reuseExistingServer: false`.  
4. Workers capped at **2** (local) / **1** (CI).  
5. Set `PLAYWRIGHT_REUSE=1` only when attaching to a known-good existing server.  
6. Database: existing local MySQL used by Laravel Feature tests (not production). No `migrate:fresh`.

## Env categories (no secret values)

- Storefront: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_*`, `NEXT_PUBLIC_INTEGRATION_MODE` (hybrid/fixture/live)
- API: DB_*, `APP_KEY`, Sanctum/CORS, sandbox payment/AI keys if present
- Playwright: `PLAYWRIGHT_PORT`, `PLAYWRIGHT_BASE_URL`, `PLAYWRIGHT_REUSE`

## Determinism

- Design-slug fixtures: `electronics`, `sony-wh-1000xm5`, DesignViews for cart/checkout/confirmation  
- CMS homepage seed remains **draft** (not auto-published)  
- Payments remain **sandbox** in tests  
