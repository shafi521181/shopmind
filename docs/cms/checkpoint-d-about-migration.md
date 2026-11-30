# Checkpoint D — About Migration

## Route

`/about` → `storefront/src/app/(storefront)/about/page.tsx`

## Behavior

| CMS state | Renderer |
|-----------|----------|
| Unpublished / API 404 | `AboutDesignView` (full Stitch Design/18.About.html parity) |
| Published with sections | `PageRenderer` using seeded types: editorial_hero, image_text_split, feature_grid, trust_strip |

## Design preservation

- StorefrontShell chrome unchanged
- DesignView retained as fallback (no redesign)
- CMS section components reuse Design token classes (`font-headline-*`, `bg-surface`, spacing utilities)

## Dynamic controls

After publish: Admin disable/reorder/layout_variant/visibility reflected on next public fetch. Draft edits do not affect public until publish.

## Not invented

No new About sections beyond CMS configuration + existing DesignView fixture content for unpublished state.
