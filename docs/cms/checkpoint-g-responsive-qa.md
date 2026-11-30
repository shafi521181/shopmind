# Checkpoint G — Responsive QA

## Viewports tested (Playwright)

360 · 390 · 768 · 1024 · 1280 · 1440

Routes: `/`, `/about`, `/journal`, `/help`, `/shop`

Checks:

- `#main-content` visible
- No horizontal overflow (`scrollWidth <= clientWidth + 1`)
- Screenshot artifacts under Playwright output `parity/`

## Manual notes

- Sticky header preserved
- Mega-menu desktop-only (xl+); mobile uses drawer nesting
- Product rails switch to carousel layout where configured

Run:

```bash
cd storefront
npx playwright test e2e/design-parity.spec.ts
```

Requires a running Next server (`playwright.config.ts` webServer or existing `next start`).
