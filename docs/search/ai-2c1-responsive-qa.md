# AI-2C.1 responsive QA

Measured in the Cursor IDE browser with `Emulation.setDeviceMetricsOverride`, then cleared with `Emulation.clearDeviceMetricsOverride`. Page: `/search?q=saree` after the saree card had loaded. Heights were 800px at 320 and 900px at the other widths. Chrome's scrollbar made several layout viewports about 15px narrower than the requested width. The table uses the measured `documentElement.clientWidth`.

No horizontal overflow means `scrollWidth <= clientWidth + 1`.

| Requested | Measured client | scrollWidth | Overflow | Search control | Sort | Filters | Card |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 320 | 320 | 320 | no | Open search 44×44. Header input hidden. Overlay `#mobile-search` 192×42 and focused after Open search. | 147×26 | Filters control visible on the first 320 pass | 217×54 |
| 375 | 375 | 375 | no | Open search 44×44. Header input hidden. | 147×26 | 60×22 | 217×54 |
| 390 | 390 | 390 | no | Open search 44×44 at x=230, y=54 | 147×26 | 60×22 | 295×54 at x=40 |
| 430 | 430 | 430 | no | Open search 44×44 | 147×26 | 60×22 | 295×54 |
| 768 | 753 | 753 | no | Header `#site-search` 215×42, `focus()` succeeded. Open search hidden. | 147×26 | toggle present | 295×54 |
| 1024 | 1009 | 1009 | no | Header input 471×42 | 147×26 | Filters toggle hidden. Sidebar heading checked at 1440. | 217×54 |
| 1440 | 1425 | 1425 | no | Header input 446×42 | 147×26 | Filters heading 91×28 | 217×54 |

Below `md`, the header search field is `display: none` by the existing `hidden md:block` rule. The 44×44 Open search button opens the overlay. That overlay input accepted focus.

The fixed bag summary (`fixed right-0 bottom-28`, about 92×80) overlaps the listing search "Clear Search" control when that control sits in the lower-right of a narrow viewport. Observed at 375 and 390. At 430 the same pair did not overlap. This pill is existing chrome, not a control added in AI-2C.1. Search input, sort, filters, and the product card stayed inside the viewport width at every measured size.

Pagination: with one result the page does not render a pagination nav (`nav[aria-label*=Pagination]` was absent at the 1024 measurement). Multi-page behavior is covered by the isolated API test, not by this one-product screen.

Keyboard: at the 753px-wide layout, focusing `#site-search` moved `document.activeElement` to that input. At 320, opening search left `#mobile-search` focused.
