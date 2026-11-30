# Checkpoint F1.2 — Browser Acceptance

**Environment:**
- Admin `http://127.0.0.1:5174` (Vite dev), as Demo Admin.
- API `http://127.0.0.1:8000` (`php artisan serve`, single-threaded, so the first loads are slow).
- MySQL dev database.

**Date:** 2026-11-19 (local run of 2026-11-18 20:23–20:40 UTC).

**Input method:** clicks and typing in the Admin tab. Some steps set field values through DOM input events, because the browser tool's "fill" doesn't fire React change events. Every result was confirmed in the UI and, where noted, in the database.

## Script

| # | Step | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Open Attributes | PASS | List showed Color, Material (F1.1 QA, free text) and Size, with value chips. "Add new attribute" form on the page. |
| — | Duplicate check | PASS | "Material" was rejected: "An attribute named “Material” already exists." No request was sent. |
| — | Prepare | PASS | The F1.1 QA record (ID 4, used by product #17) was renamed in the UI to "Material notes". Same ID; type locked ("Type can't change while products use this attribute."). |
| 2 | Add "Material" | PASS after fix | First attempt: the server returned "Attribute code already exists." because ID 4 kept code `material`. Fixed by uniquifying auto codes; the retry created ID 5, code `material_2`, Bangla name উপাদান. |
| 3 | Appears in list | PASS | "All attributes (4)". Form reset. Notice "“Material” was added. Add its values →" linking to `/commerce/catalog/attributes/5/values`. |
| 4 | Open Manage Values | PASS | The "Manage values for Material" link opened "Material values" with the empty state and the "Add new value to Material" form. |
| 5 | Add "Cotton" | PASS | Saved with সুতি; row appeared. Input cleared and focus returned to the English field. |
| 6 | Add "Leather" | PASS | Row appeared. A " COTTON " duplicate attempt was blocked: "“Cotton” already exists for Material." |
| 7 | Edit Cotton → Organic Cotton | PASS | Form prefilled (Cotton / সুতি). Saved; code still `cotton`. |
| 8 | Reload | PASS | Full navigation reload. |
| 9 | Values persisted | PASS | Table shows Organic Cotton (`cotton`, সুতি) and Leather (`leather`). DB: option IDs 7 and 8, `sort_order` 0 and 1. |
| 10 | Open Add Product | PASS | `/commerce/catalog/products/new`, name "F1.2 QA Material Tote", type Variable product. |
| 11 | Select Material | PASS | "Add variant option" listed Color, Material and Size. The free-text "Material notes" was correctly not offered. |
| 12 | Values shown | PASS | Material group chips: "Organic Cotton" and "Leather". |
| 13 | Generate variants | PASS | 2 combinations generated: `F12QA-ORGANICCOTTON` and `F12QA-LEATHER`, price 1500. |
| 14 | Save product | PASS | "Save draft" created product #18 (draft, variable). DB: variant 23 → option 7, variant 24 → option 8. |
| 15 | Open Edit Product | PASS | Reloaded `/commerce/catalog/products/18`. |
| 16 | Selections persisted | PASS | Both Material chips selected. Rows show "Material: Organic Cotton" and "Material: Leather" with their SKUs and prices. |

## Extra checks

| Check | Result |
| --- | --- |
| Usage shown and Delete hidden | Values page showed "1 variant" for both values, and no Delete button. |
| Disable a referenced value | Disabling Leather made it Inactive. Edit Product kept "Leather (disabled)" selected. A new Add Product offered only "Organic Cotton". |
| Re-save with a disabled value | Leather's variant price changed to 1450 and saved. DB: 145000 minor units, still option 8. |
| Reorder persists | "Move Leather up" changed DB `sort_order` to Leather 0, Organic Cotton 1. Moved back afterwards. |
| Audit | `audit_events` rows recorded for attribute created/updated and value created/updated. |
| Responsive | At about 980 px the layout stacks: list, then form. After the compaction fix, the values table shows all row actions. |

## Clean-up and remaining QA records

| Record | State | Why kept |
| --- | --- | --- |
| Attribute 5 "Material" (Organic Cotton, Leather) | Active; Leather re-enabled; original order restored | A genuine, reusable attribute, referenced by product #18's variants. |
| Product #18 "F1.2 QA Material Tote" | **Draft** (not on the storefront), variants 23 and 24, no stock posted | It references both values. Deleting it is a product-level decision, not attribute clean-up. |
| Attribute 4 "Material notes" | Renamed from "Material"; values unchanged | Still used by product #17 (F1.1 QA). Rename it back only after removing or renaming attribute 5. |

No referenced value or variant was deleted. No orders, payments or stock movements were created.
