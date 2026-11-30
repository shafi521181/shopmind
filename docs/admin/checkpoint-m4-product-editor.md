# Checkpoint M4 — Product Editor

**Path:** `admin/src/features/catalog/ProductEditorPage.tsx`  
**View:** `admin/src/features/catalog/ProductViewPage.tsx` (`/commerce/catalog/products/:id/view`)

## UX

- Sticky action bar: Save draft, Save, Publish/Unpublish, Archive
- Tabs: Basic, Pricing, Variants, Inventory, Media, Specs, Shipping, SEO, Merchandising, AI Tools
- Unsaved changes: `beforeunload` + react-router blocker
- Validation summary for name/slug
- Preview opens storefront `/products/{slug}`
- Duplicate → new draft

## Design

Uses M2 tokens/surfaces/buttons/tabs. Responsive grid layouts per section.
