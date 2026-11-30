# Checkpoint F1.1 — Product Create/Edit Parity

Create and Edit render the same `ProductEditorPage` component with the same sections, so a field can't exist in one mode and be missing from the other. The only intended differences are listed below.

## Section parity

| Section | Create | Edit | Notes |
|---|---|---|---|
| Product information (name, slug, brand, type, summary, visibility, featured) | Yes | Yes | Slug auto-generates from the name until edited manually. |
| Images (thumbnail and gallery) | Yes (staged) | Yes | On create, files are staged with a "Not saved" badge and uploaded after the draft exists. |
| Price & stock (simple) | Yes | Yes | Opening stock posts an `opening_stock` adjustment; later stock changes post a `manual_adjustment` delta. |
| Variants (variable) | Yes | Yes | Generator, table, bulk edit and validation are identical in both modes. |
| Description (rich text) | Yes | Yes | Sanitized on the client and again on the server. |
| Attributes | Yes | Yes | Variant axes are excluded from product-level attributes. |
| Shipping & warranty | Yes | Yes | |
| Advanced: specifications, related products | Yes | Yes | |
| Advanced: AI assist | "Save draft & run AI assist" | Yes | AI needs a saved product ID; on create it saves the draft first. |
| Status | Draft (or Save & publish) | Draft / Published / Archived transitions | |
| Categories & tags | Yes | Yes | Primary category plus additional categories; tags are case-insensitively de-duplicated, max 30. |
| Tax (VAT class) | Yes | Yes | |
| SEO (title, description, keywords, canonical, OG image) | Yes | Yes | OG image uses the shared image field. |

## Intended mode differences

- **Action bar.** Create shows "Save draft" and "Save & publish". Edit shows "Save" plus a status action ("Publish", or "Unpublish" for published products). Both show "Discard changes".
- **Variant deletion** only exists in edit mode (a staged row on create is just removed). Deleting an order-referenced variant is refused by the API; the editor shows the reason and suggests marking it discontinued.

## Automated parity evidence

- `admin/src/features/f1-create-edit-parity.test.tsx`: asserts every `PRODUCT_SECTIONS` card renders in both modes, edit hydration (variant prices 1800/1500, the OG image path), and the create payload.
- `admin/src/features/catalog/product-editor/ProductEditorFlow.test.tsx`: full variable-product create flow, validation blocking, and an edit save that only `PATCH`es the changed variant.
- `backend/tests/Feature/Api/V1/Admin/F1_1ProductEditorTest.php`: server-side create with combinations, tags and sanitized description.
