# AI-2C.2 search overlay

The same `SearchBar` is used in the header and in `SearchOverlay`.

Desktop, from the `md` breakpoint up:

- Focusing the header field opens a suggestion panel under the field.
- A dim layer (`bg-charcoal/20`) sits behind the panel. Choosing it closes the panel.
- Escape closes the panel and does not stop the event, so the mobile dialog can still close on the same key.
- The clear control appears only when the field has text and returns focus to the field.

Mobile, below `md`:

- The existing Open search button opens `SearchOverlay`.
- The overlay is `fixed inset-0 z-[60]`, scrolls vertically, and pads for safe areas.
- The field is auto-focused. Close search is a 44×44 control.
- The overlay does not add a second dim layer.
- Closing the overlay returns focus to the Open search button.

Motion is a short opacity transition with `motion-safe:` and `motion-reduce:transition-none`. No animation library was added.

The results page keeps its own search form. That form is not the suggestion combobox.
