# System Overview

ShopMind AI is a premium AI-first, **single-vendor**, multi-category eCommerce platform for Bangladesh-first commerce with international-ready architecture.

## Applications

| App | Path | Stack | Port (local) |
|-----|------|-------|--------------|
| Storefront | `storefront/` | Next.js 15 App Router, React, TypeScript, Tailwind | `3000` |
| Admin | `admin/` | React + Vite + TypeScript + Tailwind | `5174` |
| Backend API | `backend/` | Laravel 12, PHP 8.3, Sanctum | `8000` |

## Supporting folders

| Path | Role |
|------|------|
| `Design/` | Immutable Google Stitch exports |
| `docs/` | Architecture + design audits |
| `infrastructure/` | Future Docker/service definitions |
| `.cursor/rules/` | Cursor project rules |

## Core principles

- Less browsing. Better decisions. Faster shopping.
- AI assists; classic shopping paths always available.
- MySQL is transactional source of truth.
- No marketplace seller subsystem.

## Current phase

**Phase 30 — Production handoff** documentation and deployment scaffolding complete.  
Live production deploy with live payments is **not** authorized until ops sign-off; see `docs/ops/` and `docs/testing/release-blockers.md`.
