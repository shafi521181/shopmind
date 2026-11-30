# AI-2C.3 clean browser acceptance

Browser: headless Microsoft Edge 157. Playwright 1.65.1, in-process `chromium.launch({ channel: "msedge" })`. OS: Windows. URL: `http://127.0.0.1:3000`. `data-cursor-ref` count: 0.

The Playwright Test worker is not the source of this evidence. See `ai-2c3-browser-runner-stability.md`. The process exit for the successful functional run was 2 because `browser.close()` timed out after the assertions. `functionalOk` was true.

## Journey

Viewport 1440×900 unless noted.

| Step | Result |
| --- | --- |
| Brand suggestion for `aar` | Aarong, in the Brands group |
| Query suggestion for `sare` | `saree`, in the Suggestions group |
| Product suggestion | Pistachio Printed and Appliqued Cotton Saree, in the Products group |
| Category suggestion | `saree`, in the Categories group |
| ArrowDown | `aria-selected="true"` on the `saree` query option |
| Enter | `/search?q=saree` |
| English results | Product link visible |
| Bangla `শাড়ি` | Same product link visible |
| Green variant | Price text `2,250` visible |
| Add to cart | HTTP 200 |
| Cart line | Product name visible |
| Remove | HTTP 200 |
| Empty bag | Exact text "Your shopping bag is empty." |
| 375px overlay | Field focused, Bangla suggestion visible, Tab from Close search wrapped to the field, Escape returned focus to Open search |

Hydration warnings: 0. API responses at 500 or above on `/api`, `/search`, `/products`, and `/cart`: 0.

One console message remained: `Failed to load resource: net::ERR_CONNECTION_REFUSED`. The message did not include a URL, and no matching 5xx response was recorded. It is not counted as a failed search assertion.

Shared product after the add/remove cycle:

- id 24
- `updated_at` 2026-11-20 19:16:01
- variant 24 on hand 50, reserved 0
- variant 25 on hand 50, reserved 0

## Axe

`@axe-core/playwright` 4.14.0, already installed.

| Region | Violations after the listbox fix |
| --- | --- |
| `#main-content form[role='search']` | 0 |
| `[role='dialog'][aria-label='Search']` with suggestions open | 0 |

Before the listbox fix, the dialog had one critical `aria-required-children` violation because headings and sections were direct listbox children.
