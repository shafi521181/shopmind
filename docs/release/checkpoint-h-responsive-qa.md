# Checkpoint H — Responsive QA

## Matrix executed

Playwright `e2e/design-parity.spec.ts`:

| Widths | Routes |
|--------|--------|
| 360, 390, 768, 1024, 1280, **1440** | `/`, `/about`, `/journal`, `/help`, `/shop` |

Criteria: `#main-content` visible; `documentElement.scrollWidth <= clientWidth + 1`; viewport screenshot artifact.

## Runs this session

| Run | Result |
|-----|--------|
| First (parity+smoke on `:3000`) | **31 passed / 16 failed** — about overflow @360/390; axe target-size; some visibility flakes after `.next` wipe |
| Re-run after footer/about fixes | **11 passed / 36 failed** — heavily contaminated by concurrent compile load / timeouts; not treated as definitive layout regression |

**Do not claim full 18-page × 6-viewport coverage** — only the five routes above were automated. Gate **fails** until a clean `next start` matrix is green.

## Fixes

- About: `overflow-x-clip`, `min-w-0`, responsive stat type scale.
- Dev server restarted after production build cleared `.next`.

## Manual / HTTP smoke (post-restart)

Key commerce/content routes re-probed on `:3000` (see session logs). Production build route table includes all critical App Router paths including `/checkout`.

## Gaps

- Categories, PDP, cart, checkout, AI, account not in Playwright width matrix this checkpoint.
- Screenshot artifacts under Playwright `test-results` / project output — not committed.
