# Phase 29 — Performance Report

**Date:** 2026-11-16  
**STOP after Phase 29.**

## Verdict

Frontend shared First Load JS is ~**103 kB** after production build on `next@15.5.29`. Database indexes for hot paths are documented and present in migrations. Redis cache/queue are **configured but not the default** in typical local `.env` (database/array drivers). **No load-test or live Core Web Vitals capture was executed in this phase** — those remain open measurement gaps.

## Checklist (35–45)

| # | Topic | Status | Finding |
|---|-------|--------|---------|
| 35 | Frontend bundle analysis | **Measured** | Shared First Load JS **103 kB**; largest client islands include PDP (~12 kB route), checkout/compare dynamic routes |
| 36 | Core Web Vitals | **Not measured** | No Lighthouse/CrUX run this session |
| 37 | Image optimization | **Partial** | `next/image` used widely; depends on sharp (advisory residual) |
| 38 | DB query optimization | **Review only** | Eloquent services; N+1 risk remains on rich admin list pages without dedicated EXPLAIN pass |
| 39 | Index review | **Pass (design)** | See `docs/architecture/database-indexing-notes.md` — catalog, inventory, orders, audit, outbox |
| 40 | Redis caching | **Configured / unused by default** | `CACHE_STORE` often `database`/`array` in local & tests |
| 41 | Queue processing | **Configured / sync in tests** | Production should use `database` or `redis` workers; webhooks/outbox depend on workers |
| 42 | Search performance | **Blocked without Meilisearch** | Scout often `null`; keyword fallback path |
| 43 | API latency | **Not load-tested** | Feature tests only; no p95 harness |
| 44 | Checkout load testing | **Not run** | Concurrency correctness covered by inventory reservation tests, not throughput |
| 45 | AI latency / cost | **Partial** | Usage/evaluation endpoints exist; no production cost dashboard asserted in CI |

## Bundle snapshot (storefront `npm run build`)

```
First Load JS shared by all             103 kB
Middleware                               34 kB
```

Notable routes (First Load JS): `/shop` & category listings ~141 kB; `/products/[slug]` ~138 kB; `/checkout` ~132 kB; static marketing pages ~112–125 kB.

Admin production build (prior run): single chunk ~566 kB minified JS — **P2** code-split opportunity.

## Recommendations (non-blocking unless noted)

| Priority | Action |
|----------|--------|
| P1 | Run Lighthouse CI on home + shop + PDP + checkout after fonts cached |
| P1 | Enable Redis cache + queue workers in staging; verify outbox drain |
| P2 | Split admin routes / dynamic import governance modules |
| P2 | Meilisearch index warm + search p95 budget when enabled |
| P3 | Covering index EXPLAIN pass on MySQL 8.4 for `products(status, published_at)` |

## What was not claimed

- Production-ready performance under concurrent checkout traffic.
- Measured LCP/INP/CLS budgets.
- Search latency SLOs with live Meilisearch.
