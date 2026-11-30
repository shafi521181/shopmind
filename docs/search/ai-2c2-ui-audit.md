# AI-2C.2 UI audit

Audit of the storefront search surfaces before the overlay work. Status is against the code that AI-2C.1 left in place.

| Surface | Status | Reuse |
| --- | --- | --- |
| Site header | IMPLEMENTED | Kept. Desktop search stays in the existing slot. Mobile uses the existing Open search button. |
| Desktop search field | PARTIAL | `SearchBar` already trimmed and encoded the query. It had no suggestions, clear control, or combobox semantics. |
| Mobile search | PARTIAL | `SearchOverlay` already opened from a 44×44 Open search button, locked body scroll, and closed on Escape. It did not show suggestions. |
| Search results page | IMPLEMENTED | `AiSearchResultsDesignView` already showed the query, count, filters, sort, and cards. Empty copy was rewritten only. The page search field was not replaced. |
| Catalog search API | IMPLEMENTED | `GET /api/v1/catalog/products` and facets stay on AI-2C.1 `preparePublicSearch`. |
| AI search API | IMPLEMENTED | `GET /api/v1/ai/search` unchanged. `semantic_available` stays false. |
| Suggestion endpoint | MISSING | No public autocomplete route existed. Staff suggestion routes are unrelated. |
| Product cards | IMPLEMENTED | Results cards were not redesigned. |
| Bag pill overlap | BROKEN | At narrow widths the fixed bag pill covered the results-page Clear Search control. |

Nothing in this pass rebuilds the header, the results grid, or a second ranker.
