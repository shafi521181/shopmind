# AI-2C.3 accessibility

Target: WCAG 2.2 AA for the search overlay, suggestion list, and results search form. This is not a full-site audit.

## Fixes

1. Search overlay traps Tab and Shift+Tab inside the dialog. Escape still closes it. Unit test: `SearchOverlay.test.tsx` ("wraps Tab and Shift+Tab inside the dialog"). Browser: Tab from Close search moved focus to the combobox, and Escape restored focus to Open search.
2. Close search has a visible `focus-visible` ring. The shared icon-button style removes the default outline.
3. Suggestion groups use `role="group"` and an accessible name. Visible headings stay on screen and are `aria-hidden`, because a listbox may own groups and options, not headings. Status, error, and empty text sit outside the listbox.

## Checks

| Check | Result |
| --- | --- |
| Search input name | "Search products" |
| Open search name | "Open search" |
| Close search name | "Close search" |
| Clear search name | "Clear Search" on results; "Clear search" on the header field |
| Combobox | `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant` while an option is active |
| Listbox | `role="listbox"`, name "Search suggestions" |
| ArrowDown | Sets `aria-selected="true"` on the query suggestion |
| Enter | Navigates to that suggestion |
| Escape | Closes the overlay and returns focus |
| Dialog | `role="dialog"`, `aria-modal="true"`, name "Search" |
| Axe on the results form and the open dialog | 0 violations |
| Touch size | Clear Search and suggestion options are at least 44px. Close search uses the 44px icon button |
| Reduced motion | Suggestion panel uses `motion-safe:transition-opacity`. Header search controls use `motion-reduce:transition-none` |
| Contrast | No axe color-contrast violation in the two scoped regions |

Keyboard coverage for brand, category, debounce, stale responses, and Bangla submit is in `SearchBar.suggestions.test.tsx` (6 tests, passed).

## Not claimed

Screen-reader announcement behavior was not tested with a screen reader. Axe does not replace that. The one console `ERR_CONNECTION_REFUSED` is recorded in the clean-browser note and is not an accessibility failure.

## Status

PASS for the checked search controls, with the screen-reader gap noted.
