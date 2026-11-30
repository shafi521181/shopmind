# AI-2C.2 keyboard and accessibility

The field is `role="combobox"` with `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, and `aria-activedescendant` while a row is highlighted. The panel is `role="listbox"` and each row is `role="option"` with `aria-selected`.

- ArrowDown and ArrowUp move the highlight.
- Enter on a highlight navigates to that row and cancels the form submit.
- Enter with no highlight submits the trimmed query to `/search?q=`.
- Escape closes the panel. In the mobile dialog the same key also closes the overlay.
- The label is “Search products”. Clear, Search, Dismiss, Open search, and Close search have explicit names.
- Touch targets for the header search, clear, submit, Open search, and Close search are 44×44. The results-page Clear Search control remains the existing 32×32 icon button.

Focus returns to the Open search button when the overlay closes. A component test covers that focus, the dialog name, and body scroll lock.

Reduced motion removes the dim and button transitions.
