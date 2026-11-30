# AI-2C.2 mobile experience and bag overlap

Measured in the Cursor IDE browser on 2026-11-21. This is not a clean headless Chrome pass. The page had 104 injected `data-cursor-ref` attributes.

| Width | Result |
| --- | --- |
| 1440 | Header combobox visible. No horizontal overflow. |
| 768 | Header combobox visible. Open search hidden. No horizontal overflow. |
| 430 | Open search visible. No horizontal overflow. |
| 390 | No horizontal overflow. With the results Clear Search control scrolled into the bag pill, the topmost element is Clear Search. |
| 375 | Open search opens a focused overlay. No horizontal overflow. Clear Search is the topmost element where the pill rectangle overlaps it. |
| 320 | No horizontal overflow. Bag pill still mounted. |

Bag overlap fix: `FloatingCartTab` is `z-30`. The results search form is `relative z-50`. The suggestion overlay is `z-[60]`. The pill is not removed. At 375 the rectangles overlap, and `elementFromPoint` on the Clear Search control hits that control, not the pill. While the overlay is open, the same check on the pill’s corner hits the overlay, so the overlay covers the pill for the duration of the search.

Bangla `শাড়ি` in the 375 overlay returned the published saree at ৳2,250 with compare-at ৳2,500, category Saree, and “View all results” for the Bangla query. Escape closed the overlay and focus returned to Open search.
