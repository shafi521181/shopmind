# Checkpoint F1.1 — Browser Tests

**Environment:** local development.
- Admin: Vite on `http://127.0.0.1:5174`.
- API: `php artisan serve` on `http://127.0.0.1:8000`, MySQL 8.4.
- Storefront: Next.js dev on `http://localhost:3000`.

**Test product:** #17 "F1.1 QA Linen Shirt" (slug `f1-1-qa-linen-shirt`), created through the Admin editor.
- Attributes: Color (black/white/navy), Size (s/m/l), Material (free text).
- No orders or financial records were created.

| # | Scenario | Steps and evidence | Result |
|---|---|---|---|
| A | Product information, switch to Variable | Filled product information on `/commerce/catalog/products/new`; picking "Variable product" swapped Price & stock for Variants. | PASS |
| B | Thumbnail staged | Chose a thumbnail image; a blob preview appeared with a "Not saved" badge. | PASS |
| C | Gallery staged | Added 3 gallery images; each showed a blob preview and a "Not saved" badge until saved. | PASS |
| D | Attributes | Material values "Linen" and "Cotton blend" (free text). Color and Size didn't appear in the product-level attribute picker because they are variant axes. | PASS |
| E | Variant generator | Color {Black, White, Navy} × Size {S, M} generated 6 rows with `QA-LINEN-*` SKUs. Regenerating reported "nothing new to generate". | PASS |
| F | Variant images | Linked gallery images to Black/S, White/S and Navy/S; thumbnails showed in the variant table. | PASS |
| G | Bulk price | Bulk sale price 1990 on the Black rows. | PASS |
| H | Bulk stock and status | Bulk opening stock 10; Navy/M set inactive. | PASS |
| I | Rich text sanitization | Entered HTML in source view with `<script>`, `onclick`, a `javascript:` link, an `<iframe>` and a table. Script, handler, unsafe link and iframe were stripped; the table was kept; `target` was forced to `_blank`. | PASS |
| — | Categories and tags | Searched and multi-selected Home & Artisanal Living (primary) and Fashion & Fine Silks. A tag repeated with different casing was de-duplicated; saved tags were `linen, summer, qa-edit`. | PASS |
| J | Save draft (create) | 42 s on the single-threaded dev server: product create 201, 4 XHR uploads 201, reorder 200, 6 opening-stock adjustments 201, then navigation to `/commerce/catalog/products/17`. | PASS |
| K | Reload hydration | After a reload, every section showed the saved values: variants, prices, images, links, attributes, categories, tags, description. | PASS |
| L | Database check | 6 variants, 12 variant attribute rows, media primary and variant links, balances of 10 each — all as entered. | PASS |
| M | Edit save | Changed Black/S stock by −2 and removed the Navy image. Requests: product PATCH, 6 variant PATCHes (since reduced to changed variants only), `DELETE` media 4 (file removed), reorder, one `manual_adjustment` −2. Database confirmed (Black/S on hand 8). | PASS |
| N | Save & publish | Status became Published. | PASS |
| O | Storefront PDP (live) | See below. | PASS (after an environment workaround) |
| P | Responsive at 390 × 844 | No horizontal page overflow (`scrollWidth` 390). All 11 section cards stack in one column, with the sidebar below. The 980 px variant table scrolls inside its 331 px container (`overflow-x: auto`). The action bar is `position: fixed; bottom: 0` and stayed visible at the top, middle and bottom of the page. | PASS |
| Q | Other image fields and Discard | Category form image field: upload, library and URL controls present; unsafe URLs rejected; valid URL accepted; Remove clears it (details in the image field audit). "Discard changes" on product #17 restored the original name, and the bar returned to "All changes saved". | PASS |

## Test O — Storefront PDP

**Initial result.** "Product not found". Two causes:
1. `storefront/.env.local` sets `NEXT_PUBLIC_USE_CATALOG_FIXTURES=true`, so catalog reads are served from fixtures.
2. Under load the single-threaded API took up to 60 s per request. The storefront's 15 s client timeout then fell back to fixtures.

The load came from repeated storefront home-page renders (about 10 API calls each), triggered by an external `/json/version` probe hitting port 3000.

**Workaround.** `.env.local` was **not** edited. The storefront dev server was restarted with a process-level override, `NEXT_PUBLIC_USE_CATALOG_FIXTURES=false`. After the check it was restarted again without the override, so it is back in its configured fixture mode.

**Verified on `http://localhost:3000/products/f1-1-qa-linen-shirt`:**
- Title, breadcrumb (Home & Artisanal Living) and SKU `QA-LINEN-BLACK-S`.
- 3 gallery images. The primary has the alt text "F1.1 QA linen shirt front".
- 5 variant options; the inactive Navy/M is hidden.
- Prices: Black variants show the ৳1,990 sale price; White/S shows the ৳2,400 regular price.
- **Description:** sanitized HTML (H2, bold/italic, list, size table). The `javascript:` link has no `href`; the external link has `target="_blank" rel="noopener noreferrer"`; no script, handler or iframe markup.
- **Specifications:** "Material: Linen, Cotton blend", "Color: Black, White, Navy", "Size: M, S" (variant values aggregated).
- **Meta description** comes from the product's SEO description.
- **Variant images.** The first run showed the gallery did not follow the selected variant, because the gallery and purchase panel are siblings. This was fixed: `PurchasePanel` reports `onVariantChange`, and `ProductGallery` focuses the matching image. Re-tested: Black/S jumps to its linked image (media 2) and White/S to media 3; variants without an image keep the current one. Database links confirmed (media 2 → variant 17, media 3 → variant 19).

## Automated suites (final run)

| Suite | Result |
|---|---|
| Admin `tsc -p tsconfig.app.json` | 0 errors |
| Admin ESLint | 0 errors (2 existing warnings) |
| Admin Vitest | 58/58 passed (28 files) |
| Admin production build | Passed |
| Storefront `tsc --noEmit` | 0 errors |
| Storefront ESLint | 0 errors (2 existing warnings) |
| Storefront Vitest | 73/73 passed (28 files) |
| Laravel full suite | 178 passed, 1671 assertions |
| Laravel `F1_1ProductEditorTest` | 7 passed, 104 assertions |

The storefront production build was not run in this pass, because `next build` would overwrite the `.next` directory used by the running dev server.
