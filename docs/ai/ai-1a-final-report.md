# AI-1A final report

Checkpoint date: 2026-11-20. Backend only. The storefront chat UI was not changed. AI-1B was not started. Nothing was deployed or committed.

## 1. Existing architecture

Sessions, search, compare, recommend, sandbox, and optional OpenAI were already present. See `ai-1a-existing-system-audit.md`.

## 2. APIs reused

`/api/v1/ai/sessions`, chat, show, stream, escalate, close, `/ai/search`, recommend, compare, advise, and product ask. Staff AI config routes were not duplicated.

## 3. New services

No new HTTP route. Extended `IntentExtractionService`, `CatalogGrounding`, `SqlCatalogSearchIndex`, `SemanticSearchService`, `ShoppingAssistantService`, `AiSessionService`, and the assistant controller. `ProductQueryService` gained optional variant color and size constraints used only when those filters are present.

## 4. Catalog grounding

PASS for published ids, slugs, and prices from MySQL. Live linen shirt 17 matched at 199000 minor units.

## 5. Search accuracy

PASS in PHPUnit for budget, range, category, brand, sale, and the empty query. Live budget search returned only the linen shirt under 5000 taka.

## 6. Bangla and English

PASS in PHPUnit for the Bangla ২০০০ example and the English examples in the brief. This is keyword parsing. Unsupported paraphrases are listed in `ai-1a-query-understanding.md`.

## 7. Variants and stock

PASS in PHPUnit: “Black shirt size S” returned the Black / S variant with `matches_request` true, and “available electronics” dropped a zero-balance product. Live variant query was NOT TESTED after HTTP 429. Product 17’s AI availability matched the catalog product status `in_stock`.

## 8. Session security

PASS in PHPUnit. Staff is not the owner. Cross-customer and guest/customer mixing return 403. Idle expiry returns `ai_session_expired`.

## 9. Response contract

PASS. `message_id`, grounded `products`, `provider_mode`, `live_model_called`, `sandbox_response`, `follow_ups`, `error`, and separate catalog versus provider timings.

## 10. Sandbox

PASS. The fixed sentence is `sandbox_response`. The visible `message` is the catalog sentence. No network call under `Http::preventStrayRequests()`.

## 11. OpenAI

Not ready to call. Disabled, no key in the environment that was checked, errors redacted. Requirements for a later live call are in `ai-1a-provider-readiness.md`.

## 12. Security

PASS for the cases in `ai-1a-security.md`. Retrieval does not place orders or change stock.

## 13. API tests

AI feature tests 12 passed. Live results in `ai-1a-api-tests.md`. One live variant search was 429.

## 14. Regression

221 passed, 2320 assertions, 0 failures, 0 skipped.

## 15. Performance

`Env::disablePutenv()`, Apache, and port 8001 were not changed. One 20-call search sample on `/ai/search?q=shirt`: 17 HTTP 200 and 3 HTTP 429. Wall-clock p50 170.2 ms, p95 203.5 ms. The script’s catalog_ms p50 64 and p95 85 counted the three 429 bodies as 0, so those percentiles are not a clean 200-only sample. A later 10-call sample was entirely 429. Provider latency was not measured because the live model was not called. Retrieval stays on the bounded published query.

## 16. Limitations

- Lexicon only, not general Bangla or English understanding.
- Prior-turn filters are not remembered automatically.
- Guest possession of the token is the guest credential.
- No currency cost ledger.
- Meilisearch, visual search, forecasting, and the storefront chat UI are unchanged.
- Public cards expose stock status, not unit counts.

## 17. AI-1B

The session and product payload is stable enough for a storefront client to render. AI-1B was not started.
