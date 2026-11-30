# Checkpoint F1.2 — Attribute Value Management

**Route:** `/commerce/catalog/attributes/:attributeId/values` (`admin/src/features/catalog/attributes/AttributeValuesPage.tsx`, lazy-loaded)

## Page

- **Header:** crumbs Catalog / Attributes / {name}; title "{name} values"; a "← All attributes" link.
- **Left: "Values (N)"** table (`data-testid="attribute-values-table"`) with four columns:
  - **Order:** ↑/↓ buttons (`aria-label="Move {label} up/down"`). They are disabled at the ends and while a filter is active.
  - **Value · বাংলা:** the English label and its mono value code, with the Bangla label below.
  - **Status · usage:** an Active/Inactive badge, then "N variants", "N products" or "Not used".
  - **Actions:**
    - "Edit".
    - "Disable"/"Enable".
    - "Delete", shown **only when the value is unused**.
- **Filter:** appears when there are more than 6 values.
- **Right: "Add new value to {name}" / "Edit value · X"** form:
  - "Value name (English) *".
  - "Value name (বাংলা)" (`lang="bn"`).
  - Edit mode only: "Value code" and "Active (selectable for new products)".
- **Non-list attributes:** free-text, number and yes/no attributes show an explanation instead of the table.

**Fast entry:** after "Add value", both inputs clear and focus returns to the English field, so several values can be typed in a row.

## Rules enforced by the API

`AttributeService`, reached through `AdminAttributeValueController`:

| Rule | Behaviour |
| --- | --- |
| Required label | 422 validation error on `label`. |
| Duplicate label | Case- and whitespace-insensitive within the attribute → 422 `attribute_value_duplicate` ("“Cotton” already exists for Material."). |
| Value code | `Str::slug(label, '_')`. Bangla-only labels get `value_{n}`. A code clash returns 422 `attribute_value_code_taken`. |
| Rename | Updates the same `attribute_options` row, so the **ID never changes**. The code stays the same unless it is explicitly edited. |
| Delete while referenced | 422 `attribute_value_in_use`, with the count and a "Disable it instead" hint. Unused values delete normally. |
| Disable / enable | `is_active` flag. Disabled values are hidden from **new** selections in the product editor. Existing variants keep them, and they can still be re-saved. |
| Reorder | `PUT …/values/order` with every value ID exactly once. Otherwise 422 `attribute_value_order_invalid`. Sets `sort_order` to the list index. |
| Ownership | A value ID from another attribute → 404 `attribute_value_not_found`. |
| Legacy bulk sync | `PATCH /attributes/{id}` with `options` (old drawer contract) now refuses to drop a referenced value (`attribute_value_in_use`). |

Every create, update and delete writes an `audit_events` row: `catalog.attribute_value.created/updated/deleted`, with `option_id` in the payload.

The UI applies the same required and duplicate checks before sending, and shows server errors in a `role="alert"` box. Reorder is optimistic and reverts if the API fails.

## Multilingual (English + Bangla)

- English stays in the existing `attribute_options.label` and `attributes.name` columns, so every existing reader keeps working.
- Bangla is stored in new nullable JSON columns, `label_translations` and `name_translations`, as `{ "bn": "…" }`.
- The value keeps **one ID** across languages; there are no per-locale duplicate rows.
- Only `bn` is accepted. Other keys, such as `fr`, are dropped by `AttributeService::normalizeTranslations`, and empty strings become `null`.
- English is the fallback when Bangla is empty, matching the Admin hint text.
- Product detail responses expose `value_translations` next to `value` for later storefront use.
- No Arabic, Hindi or French was added.

## Migration

`2026_11_19_000000_add_f1_2_attribute_value_fields.php` is additive only, and every change is guarded by `hasColumn`:

- `attribute_options.label_translations` JSON, nullable.
- `attribute_options.is_active` boolean, default true.
- `attributes.name_translations` JSON, nullable.

It was applied to the dev database with `php artisan migrate --force`. `migrate:fresh` was **not** run.
