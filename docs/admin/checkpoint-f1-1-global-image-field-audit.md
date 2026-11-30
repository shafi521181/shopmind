# Checkpoint F1.1 — Global Image Field Audit

## Shared components (`admin/src/components/media/`)

| Component | Purpose |
|---|---|
| `AdminImageField` | Single image: drag-and-drop or click upload, **Upload**, **Media library**, **Use URL** (validated), preview, **Replace**, **Remove**, upload progress bar, **Retry** on failure, "could not load this image" state for broken previews. Stores the absolute media URL (`url`, falling back to `path`). |
| `AdminImageGalleryField` | Multiple images: staged files with "Not saved" badges, per-item alt text, thumbnail (primary) selection, drag reorder (dnd-kit), per-item progress and Retry. Linking a gallery image to a variant is added on top by the product editor's `ProductImagesSection`. |
| `AdminMediaPicker` | Library dialog over catalog and CMS media, searchable by filename, alt text or product, with in-dialog upload and Retry. |
| `mediaUtils.ts` | `validateImageFile` (JPEG/PNG/WebP, max 5 MB, non-empty), `validateImageReference` (http/https, root-relative or storage-relative paths; rejects `javascript:`, `data:`, `//` and whitespace/quote injection), `resolveMediaUrl`, and `useObjectUrlRegistry`, which revokes object URLs on removal and on unmount. |
| `galleryModel.ts` | `stageFiles`, `stageLibrary`, `normalizePrimary` (exactly one primary), `setPrimary`, `isStaged`. |

**Rules followed**
- A URL typed into "Use URL" is shown as an external reference, never as an uploaded image.
- Removing an image from a form only clears that form's reference; shared library or CMS assets are never deleted.
- Product media is a product-owned copy: library attach copies the file, so deleting it from a product removes only the product's copy (Laravel `test_library_attach_copies_file_and_removal_keeps_source_asset`).

## Server-side validation

`backend/app/Support/ImageReferenceRules.php` (`nullable|string|max|regex`) uses the same accept and reject rules as the client and is applied to every stored image reference. Laravel test `test_image_reference_fields_reject_unsafe_schemes_across_modules` returns 422 for `javascript:`, `data:`, `//evil` and quote injection, and accepts `cms/media/cat.webp`, `https://…`, `/storage/…` and an empty logo.

## Coverage matrix

| Admin location | Field | Component | Upload | Library | URL | Server rule |
|---|---|---|---|---|---|---|
| Product editor → Images | Thumbnail | `AdminImageGalleryField` (primary item) | Yes | Yes | — | `ProductMedia` upload validation (MIME and size) |
| Product editor → Images | Gallery | `AdminImageGalleryField` | Yes | Yes | — | Same; reorder enforces one primary |
| Product editor → Variants | Variant image | Gallery item linked to a variant (`ProductImagesSection`) | Via gallery | Via gallery | — | `product_variant_id` scoped to the owning product (`test_media_variant_assignment_is_scoped_to_owning_product`) |
| Product editor → SEO | OG image | `AdminImageField` | Yes | Yes | Yes | `ProductPimRules` `og_image_path` |
| Categories form | Category image | `AdminImageField` | Yes | Yes | Yes | `Store/UpdateCategoryRequest` `image_path` |
| Brands form | Brand logo | `AdminImageField` (square) | Yes | Yes | Yes | `Store/UpdateBrandRequest` `logo_path` |
| CMS → Articles | Hero image | `AdminImageField` | Yes | Yes | Yes | `CmsArticleController` `hero_image_path` |
| CMS → Articles | OG image | `AdminImageField` | Yes | Yes | Yes | `CmsArticleController` `og_image_path` |
| CMS → Visual Builder page settings | Open Graph image | `AdminImageField` | Yes | Yes | Yes | `CmsPageController` `og_image_path` |
| CMS → Visual Builder section form | Media "Image" | `AdminImageField` (sets `imageUrl` and `media.url`) | Yes | Yes | Yes | Section content sanitized by the CMS sanitizer |
| CMS → Visual Builder canvas | "Pick image" | `MediaPickerModal` (builder's own picker, kept) | Yes | Yes | — | CMS media upload validation |
| Settings → Store | Store logo | `AdminImageField` (square) | Yes | Yes | Yes | `SettingsAdminController::upsert` (`store.logo_url`) |
| Product description | Inline image | `RichTextEditor` image insert | — | Yes (`AdminMediaPicker`) | Yes (validated) | `RichTextSanitizer` `src` scheme check |
| Catalog → Media library page | Product media upload | Page-level file input | Yes | n/a | — | `ProductMedia` upload validation |
| CMS → Media page | CMS asset upload | Page-level file input with alt text | Yes | n/a | — | CMS media upload validation |

**Not migrated.** The two library management pages (Catalog Media library, CMS Media) keep their page-level upload inputs, because they *are* the library. The Visual Builder canvas keeps `MediaPickerModal` for its inline "Pick image" action; its page settings and section form fields use the shared field.

## Browser verification (Category form, test Q)

On `/commerce/catalog/categories` → "+ Add category":
- The image field showed the drop zone, Upload, Media library and Use URL.
- `javascript:alert(1)` was rejected with "Only https:// (or http://) image URLs are allowed."
- `//evil.example/x.png` was rejected with "Protocol-relative URLs are not allowed."
- `https://cdn.example.com/cat.webp` was accepted. Replace and Remove appeared, and the unreachable host showed "could not load this image" rather than a broken preview.
- Remove returned the field to the empty upload state. The dialog was closed without saving.
