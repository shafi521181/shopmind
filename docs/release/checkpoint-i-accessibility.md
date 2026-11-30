# Checkpoint I — Accessibility

**Target:** WCAG 2.2 AA (automated axe + targeted fixes). Automated PASS ≠ full conformance.

## Results

| Suite | Result |
|-------|--------|
| Responsive + smoke non-axe | Green companion evidence |
| axe (`accessibility.spec` + smoke axe) after contrast/drawer fixes | **21 failed** — EXIT 1 (`_i-playwright-axe.txt`) |
| Critical `aria-hidden-focus` (cart drawer) | **Fixed** (`inert` when closed) |
| Floating AI `label-content-name-mismatch` | **Fixed** (name aligns with “Ask AI”) |
| Shop icon buttons `button-name` | **Fixed** (aria-labels on Catalogy cards) |
| Category scroll buttons | **Fixed** (icons `aria-hidden`) |
| PDP gallery controls | **Fixed** (aria-labels + hidden icons) |

## Remaining serious findings (not claimed closed)

- Residual **color-contrast** on some DesignView surfaces (`text-outline-variant`, `opacity-60` overlays, branded `#16835D` chips, login muted links)
- Possible additional icon-only controls in DesignViews not yet labeled
- Admin axe workflows **NOT TESTED** in this checkpoint

## Gate status

**FAIL** — serious/critical axe violations remain on storefront acceptance suite; do not claim WCAG conformance.
