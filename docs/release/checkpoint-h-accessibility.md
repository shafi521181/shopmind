# Checkpoint H — Accessibility

**Target:** WCAG 2.2 AA  
**Tooling:** `@axe-core/playwright` in `e2e/smoke.spec.ts` + manual keyboard checks (skip link).

## Automated run (this session)

```text
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
npx playwright test e2e/smoke.spec.ts --project=chromium
```

Initial run (stale `.next` + pre-fix footer): **axe serious failures** on footer policy links — WCAG **2.5.8 Target Size** (`target-size` / `target-offset`).

Re-run after code fixes: axe suite **still not green** (server timeouts / residual serious findings under load). Treat gate as **open** until a stable `next start` axe pass.

### Fix applied

`SiteFooter` links and contact anchors now use `min-h-11` / `inline-flex` touch targets. Header cart/wishlist use hydrated counts (SSR-safe). Root `body` uses `overflow-x-clip`.

## Manual keyboard

| Check | Result |
|-------|--------|
| Skip to content focuses `#main-content` | Covered by smoke test |
| Primary nav + mega submenu focus-within | Present in `SiteHeader` |
| Mobile menu button labeled | `Open menu` |

## Remaining / not fully closed

- Full axe suite must be re-green after footer fix (see `_playwright-h-rerun.txt`).
- Color contrast deep audit not re-measured with Lighthouse.
- Carousel/dialog patterns rely on existing components — spot-check only.

## Severity disposition

| Severity | Item | Status |
|----------|------|--------|
| High | Footer target size (2.5.8) | **Fixed in code** — re-verify |
| Medium | About mobile overflow impacting usability | Mitigated (`overflow-x-clip` + stat typography) |
| Low | Custom font eslint warning in root layout | Open (non-blocking) |
