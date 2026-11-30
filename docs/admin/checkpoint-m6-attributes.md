# Checkpoint M6 — Attributes & Groups

## Implemented & Verified

- **Schema (`attribute_groups` + `attributes` extensions):** Added `attribute_groups` table and `attribute_group_id`, `input_type`, `sort_order`, `is_active` on `attributes`.
- **Attribute Groups API (`AdminAttributeGroupController`):** `GET/POST/PATCH/DELETE /staff/catalog/attribute-groups`.
- **Attributes API (`AdminAttributeController` + `AttributeService`):**
  - Supports `?paginated=1`, `q`, `type`, `attribute_group_id`, `is_active` filters, and `withCount('productValues')`.
  - `syncOptions()` matches existing option `value`s in-place so `AttributeOption` IDs referenced by products/variants are preserved!
  - `delete()` blocks removing attributes used in `product_attribute_values` (`422 attribute_in_use`).
- **Admin UI (`AttributesPage` + `ProductEditorPage`):**
  - Fixed invalid `"select"` type bug (now submits valid `"enum"` + `input_type`).
  - Attribute Groups strip + server-paginated Attributes table + Edit Drawer with Option Values CRUD.
  - Wired `syncAttributeValues` directly into `ProductEditorPage` Variants tab.
