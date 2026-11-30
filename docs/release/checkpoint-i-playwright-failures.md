# Checkpoint I — Playwright Failure Analysis

## H-era failure cluster (root cause)

| Class | Finding |
|-------|---------|
| **C** Server startup | Playwright `reuseExistingServer` attached to corrupted `next:dev` on `:3000` after mixed `next build` / `next:dev` on the same `.next` |
| **D** Resource contention | Unbounded workers + compiling `next:dev` caused timeouts/aborts |
| **A** Application | Mobile horizontal overflow (shop chips, journal tabs); cart drawer `aria-hidden-focus`; `secondary-container` + white/`on-secondary` contrast |

Evidence from server logs: `Cannot find module './####.js'`, React Client Manifest `SegmentViewNode` errors, `/sitemap.xml` 500 on corrupted cache.

## Config fixes (not timeout padding)

- Default Playwright port **3011**
- `webServer: npx next start` with `reuseExistingServer: false` unless `PLAYWRIGHT_REUSE=1`
- Workers capped at **2**
- Traces/screenshots on failure

## Application fixes

- Shop/journal horizontal scroll containers: `min-w-0 max-w-full overscroll-x-contain`
- `html`/`body` `overflow-x-clip`
- Cart drawer: `inert` + `tabIndex=-1` when closed
- Badge/text contrast: `text-on-secondary-container` on orange container; category stars use `text-secondary`
- Outline token darkened for AA (`#5c5868`)

## Verification runs

| Run | Result |
|-----|--------|
| Against corrupted `:3000` (H) | 11–31 pass / many fail |
| Against clean `:3011` (I-1) | **94 passed**, overflow + a11y failures |
| After overflow/a11y fixes (I-2) | **116 passed / 21 failed** — **all failures axe color-contrast**; **responsive 18×6 = 108/108 PASS** |

Commands:

```text
$env:PLAYWRIGHT_PORT='3011'; $env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:3011'; $env:PLAYWRIGHT_REUSE='1'
npx playwright test e2e/smoke.spec.ts e2e/accessibility.spec.ts e2e/responsive-matrix.spec.ts --project=chromium
# EXIT=1 (a11y residual); responsive matrix green
```
