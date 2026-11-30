# Checkpoint D — Journal Migration

## Routes

| Route | Behavior |
|-------|----------|
| `/journal` | `CmsPageBridge` → PageRenderer when published; else `JournalDesignView` |
| `/journal/[slug]` | Resolves CMS article for metadata; body remains `BlogDetailsDesignView` Stitch shell |

## Article ownership

- Listing cards: `blog_grid` + `resolveCmsArticles` (published only)
- Article records: `cms_articles` — not copied into page section JSON
- Empty articles: honest empty state in CMS mode; DesignView fallback when page unpublished

## Design preservation

`JournalDesignView` / `BlogDetailsDesignView` remain visual source when CMS page unpublished. No generic blog template substitution.
