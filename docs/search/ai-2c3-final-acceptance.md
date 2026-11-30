# AI-2C.3 final acceptance

Date: 2026-11-21. Search module only. The platform was not deployed and is not launch-ready.

| # | Item | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Search overlay | PASS | Headless Edge: dialog focused, Bangla suggestion, Escape, focus returned |
| 2 | Query suggestions | PASS | `sare` suggested `saree` in the Suggestions group |
| 3 | Product suggestions | PASS | Published Pistachio saree in the Products group |
| 4 | Brand suggestions | PASS | `aar` suggested Aarong |
| 5 | Category suggestions | PASS | `sare` suggested category `saree` |
| 6 | English search | PASS | Enter opened `/search?q=saree` with the product link |
| 7 | Bangla search | PASS | `শাড়ি` showed the same product |
| 8 | Keyboard navigation | PASS | ArrowDown set `aria-selected`; Enter navigated; unit tests cover brand, category, debounce, and stale responses |
| 9 | Focus restoration | PASS | Escape returned focus to Open search. Tab wraps inside the dialog |
| 10 | Mobile layout | PASS | 320, 375, 390, 430, 768, 1024, 1440. No horizontal overflow |
| 11 | Bag overlap | PASS | Clear Search and the bag pill rectangles do not intersect at those widths |
| 12 | Search results | PASS | English and Bangla result links |
| 13 | Product details | PASS | Product heading visible |
| 14 | Variant selection | PASS | Green selected. Price text `2,250` visible |
| 15 | Add to cart | PASS | HTTP 200. Cart showed the product |
| 16 | Remove from cart | PASS | HTTP 200. Empty bag text visible. Stock unchanged |
| 17 | Browser hydration | PASS | 0 hydration warnings. 0 `data-cursor-ref` |
| 18 | Browser runner stability | PARTIAL | Page and context close. `browser.close()` timed out on 4 runs. Process exit 2. Playwright Test worker also hung in earlier runs |
| 19 | Accessibility | PARTIAL | Axe 0 violations on the results form and open dialog. Keyboard checks passed. No screen reader was used |
| 20 | Search API security | PASS | Isolated publication tests plus live injection, length, and facet probes |
| 21 | Candidate cap characterization | PASS | 50→50, 200→200, 250→200 for lexical `capstone` |
| 22 | Pagination completeness | PARTIAL | Totals above 200 are the retrieval window, not the full match set |
| 23 | Laravel regression | PASS | 266 passed, 2977 assertions |
| 24 | Storefront regression | PASS | tsc 0, ESLint 0 errors / 3 warnings, Vitest 142, build 0 |
| 25 | Admin regression | PASS | tsc 0, ESLint 0 errors / 2 warnings, Vitest 129 on the repeat, build 0 |
| 26 | Production builds | PASS | Storefront `next build` 0. Admin `vite build` 0 |
| 27 | Search module acceptance | PASS | Customer search, cart round trip, and regressions passed. Partials above stay documented |
| 28 | Public launch readiness | NOT READY | Debug settings, shared auth cookie, payments, courier, and scale were not certified |

Shared product 24 was not modified. `updated_at` remained 2026-11-20 19:16:01. Each variant remained 50 on hand and 0 reserved.

Semantic retrieval and hybrid vector search were not implemented.
