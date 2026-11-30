# Checkpoint J — Design Parity After Accessibility Fixes

**Policy:** Preserve Google Stitch / DesignView visuals. Accessibility changes must be minimal and targeted.

## Surfaces reviewed (code + prior DesignView parity)

| Surface | Parity impact |
|---------|---------------|
| Home / shop / category / PDP | Layout, spacing, typography unchanged; icon rendering still Material Symbols |
| Cart / checkout | Form labels use existing label typography; no new chrome |
| Deals filters | Selects retain rounded-full Stitch styling; sr-only labels invisible |
| Help / contact / login | Contrast tweaks only (ink tokens) |
| Badges (Living Icon) | Orange fill retained; ink uses `on-secondary-container` |

## Unavoidable a11y-related deltas

1. Slightly darker muted/outline copy.  
2. Help priority chip darker gray.  
3. PDP 4K Reel inactive state uses translucent background instead of whole-button opacity fade.  
4. Icons drawn via CSS `content` (visual identical when font loads).

## Not redesigned

- No card system swaps  
- No generic button replacements  
- No navigation structure changes  
- `/Design` HTML untouched  

## Responsive regression

`e2e/responsive-matrix.spec.ts` **108/108 PASS** on `:3011` (`--workers=1`).
