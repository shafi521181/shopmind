# Checkpoint M2 — Design System

**Date:** 2026-11-17  
**Scope:** Enterprise Admin visual foundation (tokens + shared primitives)

## Reference images

| File | Status |
|------|--------|
| `Design/Admin References/` | **Was missing** at audit start |
| `Design/Admin References/ref-01-biosynthesia-products.webp` | Copied from Cursor session assets |
| `Design/Admin References/ref-02-bloom-suite.webp` | Copied from Cursor session assets |
| `Design/Admin References/ref-03-biosynthesia-products-alt.png` | Copied from Cursor session assets |

Visual direction: fixed left sidebar, white surfaces, purple primary `#5634D9`, KPI cards, compact tables, floating bulk bar. Inspiration only — not pixel-copied.

## Tokens (`admin/src/styles/tokens.css`)

| Token | Value |
|-------|-------|
| Primary | `#5634D9` |
| Primary hover | `#4626BE` |
| Canvas | `#F7F7F9` |
| Surface | `#FFFFFF` |
| Text primary | `#171717` |
| Text secondary | `#666666` |
| Border | `#E8E6E1` |
| Success | `#16835D` |
| Warning | `#D97706` |
| Danger | `#C83B3B` |

Also defined: spacing scale (`--space-1`…`--space-12`), radius, shadows, typography sizes, z-index, focus ring, reduced-motion overrides, table density, breakpoints documentation vars.

Backward-compatible aliases (`--color-ai-violet`, `--color-charcoal`, etc.) keep existing modules working.

## Typography

- UI: Manrope + **Noto Sans Bengali** fallback (`admin/index.html`)
- Editorial: DM Serif Display (logo mark only)

## Principles

- Reuse React + Tailwind + existing components
- No new UI frameworks / icon libraries (inline SVG)
- Honest metrics only (source-labeled KPIs)
- M3 owns server-side table data operations
