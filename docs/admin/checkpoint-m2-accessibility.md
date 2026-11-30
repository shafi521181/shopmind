# Checkpoint M2 — Accessibility

**Target:** WCAG 2.2 AA (incremental)

## Improvements

| Area | Change |
|------|--------|
| Focus | Global `:focus-visible` ring on primary |
| Contrast | Updated success/danger/warning tokens for clearer badges |
| Sidebar | `aria-label`, expandable groups `aria-expanded`, collapsed labels `sr-only` |
| Mobile nav | `role="dialog"` + Escape |
| Tables | Checkbox labels; ActionMenu keyboard Escape |
| Forms | Required indicators + `sr-only` |
| Motion | `prefers-reduced-motion` zeroes motion tokens |
| Loading | Skeleton `role="status"` |

## Known gaps (not claiming AA complete)

- Full axe audit of all 120 screens not re-run in M2
- Some legacy pages still use dense JSON panels
- Command palette a11y inherited from prior phase

## Notifications

Badge appears only when `notifications.length > 0` (currently one RBAC reminder item from shell — not fake order counts).
