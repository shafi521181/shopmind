# Checkpoint M1 — Browser Verification

**Date:** 2026-11-17  
**Tooling:** Cursor IDE browser (`viewId` ce8abd)  
**Admin:** `http://127.0.0.1:5174`  
**API:** `http://127.0.0.1:8000`  
**Session:** Already authenticated as **Demo Admin** (`admin` role)

## Services

| Service | URL | Status |
|---------|-----|--------|
| Admin Vite | :5174 | UP |
| Laravel API | :8000 | UP |
| Storefront | :3000 | Assumed from prior session; not re-validated in every step |

## Tests executed

| # | Action | Result | Classification |
|---|--------|--------|----------------|
| 1 | Open `/admin/settings/credentials` | Credential create form visible | WORKING |
| 2 | Navigate Catalog → Products | 13 products; KPIs; status tabs; Export/Add; Archive/Delete | PARTIALLY (client page) |
| 3 | Open product `#1` editor | Basics/Variants/Media; Save/Archive; no SEO/sale/specs | PARTIALLY |
| 4 | Open `/content/cms` | Help Center, Journal, About; Form editor links; workflow buttons | PARTIALLY |
| 5 | Open Visual builder `/content/cms/visual/3` | Add/Hide/Dup/Del/Up/Down/Drag/Save draft/Preview/Submit/Approve/Publish/Revision v1; page **Draft** | PARTIALLY (controls work; publish path not storefront-verified) |
| 6 | Timed staff APIs via browser `fetch` + cookies | Cold 1.8–11.5s; warm 1.4–2.4s | Performance issue confirmed |
| 7 | Orders directory | Loaded filters; empty state “No results” (DB orders=0) | PARTIALLY / limited verification |
| 7b | Customers directory | Loaded; “Demo Customer” row + lifecycle filters | PARTIALLY |
| 8 | Product save persistence round-trip | NOT fully re-tested this pass (editor load confirmed) | NOT VERIFIED |
| 9 | CMS publish → storefront DesignView swap | NOT executed (would mutate content) | NOT VERIFIED |
| 10 | Brands/Attributes edit | Code audit only (no edit controls) | MISSING UI |

## Screenshots (session)

- Product editor: `page-2026-11-17T18-22-27-287Z.png` (temp Cursor screenshots)
- Visual CMS Help Center: `page-2026-11-17T18-24-13-839Z.png`

## Failures / friction observed

1. **SPA navigation lag:** URL changes (`/commerce/catalog`, `/products/1`, `/content/cms/visual/3`) sometimes leave previous view or blank document until delayed re-render.  
2. **CMS directory** advertises Form editor more than Visual.  
3. **Help page Draft** — storefront will not show CMS composition until approve/publish.  
4. **Empty orders** — cannot verify fulfillment UI with real rows.  
5. **Non-browser login** (PowerShell) failed with `Session store not set on request` — SPA cookie auth works.

## BLOCKED items

| Item | Reason |
|------|--------|
| Production-like latency at scale | Seed too small for SQL stress; HTTP overhead dominates |
| Live payment / prod secrets | Out of M1 scope; prior checkpoints |
| Full mutation matrix (delete/publish all modules) | Avoid destructive churn during audit |
| Storefront visual confirmation after CMS publish | Not run this pass |

## Verdict

Browser automation is **AVAILABLE** and was used. Admin login state works. Core Catalog + CMS Visual controls are **reachable**. Enterprise completeness remains **PARTIALLY WORKING** across modules; several detail/edit paths are **MISSING** or **NOT VERIFIED**.
