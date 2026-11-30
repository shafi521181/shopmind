# AI-2C.1 concierge compatibility

The concierge was not rewired. `GET /api/v1/ai/search` and the chat tools still enter through `SemanticSearchService` → `CatalogSearchManager` → `SqlCatalogSearchIndex` → `LexicalCandidateRetriever`.

Unchanged on that path:

- route group middleware `throttle:ai`
- session ownership, expiry, and context on the assistant routes
- shopping-context subject rule from AI-2B (`namesSubject` is category or brand, not color)
- product grounding, variant selection, and add-to-cart on the existing concierge UI
- no-match behavior when retrieval returns nothing
- provider authorization and the sandbox flag
- `semantic_enabled` false, so no embedding call and no live model call was enabled

`IntentExtractionService::extract` still writes an `AiSearchIntent` for the AI path. Catalog listing uses `parse()` and the isolated test asserted the intent count did not change.

Live check after MySQL was up: `GET /api/v1/ai/search?q=শাড়ি` returned `retrieval_mode=lexical_enhanced`, `ranking_version=ai-2b.1`, `semantic_available=false`, `is_sandbox=true`, `result_count=1`, product "Pistachio Printed and Appliqued Cotton Saree".

Storefront search does not send a concierge session token. Catalog requests are anonymous GETs. No session leakage was added.

The lexical candidate cap on the AI path remains 50. The new 200 cap applies only to public catalog pages.
