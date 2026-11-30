# AI-2C.3 mobile layout

Measured in headless Edge 157 after scrolling Clear Search into view. The bag pill is the fixed control whose accessible name matches `item(s)`. Clear Search is the 44×44 button inside `#main-content`.

No horizontal overflow at any width below. Rectangles do not intersect.

| Width | Clear Search | Bag pill | Overlap |
| --- | --- | --- | --- |
| 320×812 | x=108, y=768, 44×44 | x=228, y=620, 92×80 | no |
| 375×812 | x=108, y=705, 44×44 | x=283, y=620, 92×80 | no |
| 390×812 | x=122, y=681, 44×44 | x=298, y=620, 92×80 | no |
| 430×812 | x=162, y=617, 44×44 | x=338, y=620, 92×80 | no |
| 768×900 | x=496, y=465, 44×44 | x=676, y=708, 92×80 | no |
| 1024×900 | x=716, y=481, 44×44 | x=932, y=708, 92×80 | no |
| 1440×900 | x=975.7, y=417, 44×44 | x=1348, y=708, 92×80 | no |

The results search form keeps a right margin below the `xl` breakpoint (`max-xl:mr-[6.75rem]`) so the clear control sits to the left of the 92px pill. The pill was not removed and its z-index was not used as the fix.

At 375px the overlay accepted `শাড়ি`, showed the published saree, closed on Escape, and restored focus to Open search. Tab from Close search wrapped to the search field.

## Status

PASS for the measured widths.
