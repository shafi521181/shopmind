# AI-2C.1 header search

`storefront/src/components/layout/SearchBar.tsx` was not redesigned.

Behavior already in the component, and kept:

- The input is a controlled field. Bangla, English, and Banglish can be typed. There is no script-specific filter.
- Submit trims. A non-empty query navigates to `/search?q=${encodeURIComponent(q)}`.
- A whitespace-only query navigates to `/search` and does not send `q`.
- The icon button is `type="submit"` with `aria-label="Search"`. Enter and the icon submit the same form.
- No suggestion dropdown. Autocomplete is AI-2C.2.

Below the `md` breakpoint the header `SearchBar` is `hidden` and an "Open search" button (`md:hidden`) opens `SearchOverlay`, which mounts `SearchBar` as `#mobile-search` with `autoFocus`.

## Checks

Unit (`SearchBar.test.tsx`): typing `  শাড়ি  ` and submitting calls `push("/search?q=" + encodeURIComponent("শাড়ি"))`. A later whitespace submit calls `push("/search")`.

Browser, Cursor IDE browser, storefront at `http://127.0.0.1:3000`:

- Header value `শাড়ি`, icon submit, landed on `/search?q=%E0%A6%B6%E0%A6%BE%E0%A6%A1%E0%A6%BC%E0%A6%BF` and showed the published saree.
- Header value `Aarong saree`, icon submit, landed on `/search?q=Aarong%20saree` and showed the same saree.

The listing search box on the results page is a separate field (`ListingSearchField`). It is not the header component. Both end up as the `q` parameter the catalog API reads.
