# Checkpoint F1.2 — Product Editor Integration

## One attribute system

The Attributes pages and the product editor read and write the same tables, `attributes` and `attribute_options`. Variant combinations remain `product_attribute_values` rows (`product_variant_id`, `attribute_id`, `attribute_option_id`). No second attribute or value store was introduced.

| Step | IDs used |
| --- | --- |
| Values page creates "Cotton" | `attribute_options.id = 7` |
| Rename to "Organic Cotton" | still `id = 7`, code `cotton` |
| Product editor chip "Organic Cotton" | `attribute_option_id = 7` |
| Saved variant `F12QA-ORGANICCOTTON` | `product_attribute_values.attribute_option_id = 7` |

This was verified in the browser and the database. See `checkpoint-f1-2-browser-tests.md`.

## Availability in the editor

- A fresh Add Product or Edit Product load fetches every attribute with its options (`listAttributes({ per_page: "100" })`). Anything created on the Attributes pages is available on the next editor load, with no cache to clear.
- If the editor is already open in another tab, the variant manager and the specifications editor have a **"Refresh attribute list"** button. It re-fetches attributes without losing unsaved edits.
- The "Manage attributes →" link opens the Attributes page.
- Only list-of-values attributes with options are offered as variant options. Free-text attributes, such as "Material notes", stay in the specifications section.

## Disabled values

- `VariantManager` and `AttributeValuesEditor` skip options with `is_active === false` **unless** the product already uses them.
- An already-used disabled option stays selected, labelled "{label} (disabled)".
- The server accepts re-saving existing combinations that include a disabled option, so editing such a product doesn't break its variants.

## Create/edit hydration and persistence

- **Create:** after save, the variants post with `{attribute_id, attribute_option_id}` taken from the chips.
- **Edit:** the editor rebuilds the selected option chips from each variant's saved attribute values. Verified after a full reload.
- **Re-save:** a price edit on the Leather variant while Leather was disabled saved correctly. The price changed from 150000 to 145000 minor units and the variant kept `attribute_option_id = 8`.

## Safety

- Values referenced by variants can't be deleted, either through the values API or through the legacy bulk sync. Disabling is the supported path.
- Attributes referenced by products can't be deleted (`attribute_in_use`).
- Renaming a value never changes its ID, so variant combinations and SKUs stay linked.
