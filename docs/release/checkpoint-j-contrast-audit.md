# Checkpoint J — Contrast Audit

**Standard:** WCAG 2.2 AA — normal text ≥ 4.5:1; large text ≥ 3:1; non-text UI ≥ 3:1.

## Brand palette policy

Preserve approved ShopMind primaries (violet / orange). Prefer **on-*** pairing tokens and targeted muted-token darkening over global brand hue shifts.

## Token adjustments retained / applied

| Token / class | Change | Rationale |
|---------------|--------|-----------|
| `--color-outline` / `--color-outline-variant` | Darkened (Checkpoint I, retained) | Muted body/nav copy AA |
| `--color-on-secondary-container` | `#5c2400` on `#fd761a` | Badge ink (Living Icon) |
| Help priority chip | `tertiary-fixed-dim` → `on-surface-variant` | `#c9c6c5` on light surface failed |
| Auth terms/privacy | Solid `on-surface` (I) | Muted link ink failed |
| Checkout inactive steps | Removed `opacity-60` on text (I) | Opacity crushed contrast |
| PDP 4K Reel | Element opacity → `bg-inverse-surface/80`; text full-opacity | Whole-control opacity failed axe |
| Help success chips | Darker success ink `#0f5c41` (I) | Soft green on light failed |

## Areas reviewed

- Body / muted text  
- Buttons & links  
- Promotional cards / badges  
- Navigation & outline icons  
- Forms  
- Disabled / inactive states (where opacity was used for “inactive”)

## Unavoidable visual deltas (minimal)

| Surface | Delta | Why |
|---------|-------|-----|
| Help “24/7 Priority” | Slightly darker gray | AA |
| PDP Living Icon badge | Darker brown ink on orange | AA on-secondary-container |
| PDP 4K Reel thumb | Inactive state uses alpha background instead of faded text | AA |
| Outline muted copy | Slightly darker | AA |

Brand hero violet/orange unchanged.
