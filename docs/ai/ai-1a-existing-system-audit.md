# AI-1A existing system audit

Date: 2026-11-20. No OpenAI request was made. `.env` has no `OPENAI_ENABLED` or `AI_PROVIDER` override, so config stays `sandbox` and OpenAI disabled.

## What already existed

| Piece | Role |
| --- | --- |
| `POST /api/v1/ai/sessions` and chat, show, stream, escalate, close | Session API. Reused, not duplicated |
| `GET /api/v1/ai/search`, `POST /ai/recommend`, `/compare`, `/advise`, `/products/{id}/ask` | Retrieval and tools. Reused |
| `ShoppingAssistantService` | Turn orchestrator |
| `SemanticSearchService` + `SqlCatalogSearchIndex` | MySQL retrieval when Meilisearch is off |
| `CatalogGrounding` | Drops unpublished IDs and copies prices from rows |
| `IntentExtractionService` | Rule filters, previously weak on Bangla digits and ranges |
| `SandboxAiProvider` | Fixed English or Bangla sentence, no network |
| `OpenAiProvider` | Chat Completions only when enabled and a server key is set |
| `PromptInjectionGuard`, `throttle:ai` | Input guard and 20 requests/minute |
| Staff `GET/PATCH /api/v1/staff/ai/config` | Admin status. Not changed |

`ProductQueryService::listPublished` was already the published-catalog query (visibility, price, sale, stock status). AI search now passes the extra filters through that method.

## Gap this checkpoint closed

The assistant text was the sandbox sentence, not the catalog result. Stock status and variant rows were not on the card. Budget parsing missed “2000 টাকার মধ্যে” and “between 1000 and 3000”. Any logged-in user, including staff, was stored as `ai_sessions.user_id`, and any holder of a token could read any session.

## Left as-is

Review summaries, forecasting, visual search, fraud scoring, and social send adapters stay out of scope. Meilisearch stays optional and disabled.
