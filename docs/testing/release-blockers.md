# Phase 29 — Release Blockers

**Date:** 2026-11-16  
**Classification:** P0 (must fix before production), P1 (fix before public beta), P2 (near-term), P3 (backlog)  
**STOP after Phase 29.**

## P0 — Must fix before internet-facing production

| ID | Issue | Status |
|----|-------|--------|
| P0-1 | Next.js critical RCE/DoS advisories on `15.5.4` | **Mitigated** — upgraded to `15.5.29` |
| P0-2 | Live payment / shipping / OpenAI / Meilisearch credentials missing | **Open** — do not claim live commerce complete (Phase 28 blockers still apply) |

## P1 — Fix before public beta

| ID | Issue | Status |
|----|-------|--------|
| P1-1 | Playwright e2e **32/32 failed** this session — Chromium headless shell missing; `playwright install` incomplete (`cdn.playwright.dev` DNS/`ECONNRESET`) | **Open (environment)** — suite exists; Phase 11 historically passed when browsers present |
| P1-2 | Storefront `postcss` (bundled under next) high advisories — fix path wants Next 16 | **Open** — tracked; do not force Next 16 without dedicated upgrade phase |
| P1-3 | CMS homepage section → `HomepagePayload` mapping incomplete | **Open** (Phase 28) |
| P1-4 | Public catalog omits availability/stock | **Open** (by design until stock exposure decided) |
| P1-5 | Dual fixture/Sanctum auth path when not in `live` mode | **Open** |
| P1-6 | Media upload trusted client file extension | **Fixed** — MIME-derived extension |
| P1-7 | TypeScript `Product.summary` mapper mismatch | **Fixed** |

## P2 — Near-term hardening

| ID | Issue | Status |
|----|-------|--------|
| P2-1 | Admin missing `package-lock.json` → `npm audit` ENOLOCK | **Mitigated (Phase 30)** — `admin/package-lock.json` generated |
| P2-2 | Admin single ~566 kB JS chunk — code-split | Open |
| P2-3 | Redis cache/queue not default in local; workers required for webhooks/outbox | Open (prod templates use Redis) |
| P2-4 | No Lighthouse / CWV CI gate | Open |
| P2-5 | Laravel Unit suite thin vs Feature suite | Open |
| P2-6 | tinypool (Vitest toolchain) critical advisory — avoid blind `audit fix --force` to Vitest 5 | Open |

## P3 — Backlog

| ID | Issue |
|----|-------|
| P3-1 | Checkout / API load testing harness |
| P3-2 | Broader axe coverage beyond KEY_ROUTES sample |
| P3-3 | Full UI localization suite beyond AI Bangla hints |
| P3-4 | MySQL EXPLAIN covering-index pass |

## Release decision

**Not cleared for production release.**  

Cleared for **local/demo hybrid** operation with fixtures and sandbox providers, provided:

1. `next@15.5.29` is what is deployed for storefront builds.
2. Operators understand payment/shipping/AI/search live paths remain credential-gated.
3. Playwright/axe are re-run after `npx playwright install` succeeds on a networked CI agent.

## Reports

- `docs/testing/test-results.md`
- `docs/testing/security-review.md`
- `docs/testing/performance-report.md`
