# Checkpoint F1.1 — Reference Analysis

**Date:** 2026-11-18
**Scope:** Product Add/Edit redesign and global image upload UX standard.

## Reference availability

The brief refers to a reference screenshot of the target Product Add page. **No such image is present in the repository** (searched for reference/product-add image files) and none was attached to the conversation. It was therefore **not inspected**. The layout below follows the written requirements in the F1.1 brief, not a visual comparison. If the screenshot is supplied later, a pixel-level layout comparison is still outstanding.

`/Design` (Stitch source) was not modified.

## Written requirements and how they were implemented

| Requirement (from the brief) | Implementation |
|---|---|
| One page for both Create and Edit | `ProductEditorPage` serves `/commerce/catalog/products/new` and `/commerce/catalog/products/:productId` (`mode="create"` vs. edit). `ProductCreatePage` renders the same editor. |
| Left column: Product information, Images, Price & Stock / Variants, Description, Attributes, Shipping & Warranty, collapsible Advanced | `PRODUCT_SECTIONS` in `productSchema.ts`, `column: "main"`. Price & stock is shown for simple products, Variants for variable products. Advanced (specifications, related products, AI assist) is collapsible. |
| Right sidebar: Status, Category, Tags, VAT, SEO | `column: "sidebar"`: Status, Categories & tags, Tax (VAT class), SEO. |
| Simple vs. variable product | Radio choice in Product information; switches between `PriceStockSection` and `VariantManager`. |
| Sticky actions | Fixed bottom action bar with dirty state ("Unsaved changes" / "All changes saved"), Discard changes, Save draft / Save & publish (create) or Save / Unpublish (edit). |
| Responsive | Two columns on desktop; single column at mobile widths with the sidebar stacked below the main column (verified at 390 px, see browser tests). |
| Images with upload, media library, URL, preview, replace, remove, progress, retry, alt text | Shared `AdminImageField` and `AdminImageGalleryField` (see `checkpoint-f1-1-global-image-field-audit.md`). |

## Deliberate deviations

- **Section navigation pills** at the top of the editor jump to each card instead of tabs, so every field stays on one page and is saved together. Old `?tab=` links are mapped to the matching section (`legacyTabToSection`).
- **Opening stock** is entered in the editor but posted through the inventory adjustments API, never written directly to balances.
