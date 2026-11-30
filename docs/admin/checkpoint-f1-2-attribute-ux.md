# Checkpoint F1.2 — Attribute List & Add Attribute UX

**Date:** 2026-11-19
**Route:** `/commerce/catalog/attributes` (`admin/src/features/catalog/AttributesPage.tsx`)

The reference screenshots were not in the repository or the conversation, so they were **not inspected**. The layout follows the brief's written description, built with the existing M2 Admin components (`PageHeader`, `DataTable`, `SearchInput`, `Select`, `Button`, `ConfirmDialog`). No reference branding, colours or sidebar were copied.

## Layout

| Area | Contents |
| --- | --- |
| Left: "All attributes (N)" | Search ("Name, code or value"), optional Group filter, server-side `DataTable` |
| Right: "Add new attribute" / "Edit attribute · X" | `SimpleAttributeForm`, then the optional "Attribute groups" panel |

The two columns appear from the `xl` breakpoint. Below that they stack: the list first, then the form. At `lg` with the Admin sidebar open, the table column would only be about 330 px wide, so the split was moved from `lg` to `xl`. The form panel is sticky on wide screens.

## Table columns

- **Attribute name** is a button that opens the attribute for editing. Below the name:
  - the Bangla name, if set;
  - a meta line with kind, "variants", group and "inactive".
- **Values** uses `ValueChips`:
  - Shows up to 8 chips, then "+N more".
  - Disabled values render dashed and struck through (`title="Disabled"`).
  - Empty lists show "No values yet".
  - Free-text, number and yes/no attributes show "{kind} — typed per product".
- **Actions:**
  - "Edit" (`aria-label="Edit {name}"`).
  - "Manage values" (`aria-label="Manage values for {name}"`, links to `/commerce/catalog/attributes/:id/values`). Shown only for list-of-values attributes.

Search, sort and pagination use the existing `useServerTable` hook (`paginated=1`, default sort `name`). Search now also matches value labels on the server, e.g. "leath" finds Material.

## Add attribute form

One simple form; no tabs.

| Field | Notes |
| --- | --- |
| Attribute name * | Required, trimmed. Checked against loaded names (case-insensitive) for instant feedback; the API re-checks. |
| Attribute type | "List of values" (default), "Free text", "Number", "Yes / No". Mapped to the existing `type` / `input_type` columns by `attributeKinds.ts`. Locked once products use the attribute. |
| Use for product variants | Only for list-of-values; on by default. |
| Group (optional) | Existing attribute groups. |
| More settings (collapsed) | Name in Bangla, storefront filter, active flag. |

**Feedback:**
- The button shows "Saving…" while the request is in flight, and every control is disabled.
- Client-side and server errors appear in a `role="alert"` box above the fields.
- On success:
  - The list refreshes immediately.
  - The form resets.
  - A toast appears, with a notice: "“X” was added. Add its values →", linking to the new values page.

## Edit and delete

- Clicking Edit loads the same form into the right panel. Focus moves to the panel heading, which is scrolled into view.
- Cancel returns to "Add new attribute".
- Delete opens a `ConfirmDialog`. The API refuses with `attribute_in_use` while products use the attribute.

## Keyboard and accessibility

- Every action is a real `button` or link with a descriptive `aria-label`.
- Chips are a labelled list: `aria-label="{name} values"`.
- The form uses `noValidate` and shows its own messages, so errors read consistently.

## Dev-data note

An F1.1 QA attribute named "Material" (ID 4) already existed. It is a free-text attribute used by product #17 for product-level text.

- To run the acceptance script literally, it was renamed in the UI to **"Material notes"**. Renaming keeps its ID and code `material`, so product #17 is unaffected.
- This exposed a bug: a new "Material" derived the same code and the server rejected it with "Attribute code already exists."
- **Fix:** auto-derived codes are now made unique (`material_2`). An explicitly supplied code that clashes is still rejected with `attribute_code_taken`.
