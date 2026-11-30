# AI-1D existing system audit

Checkpoint AI-1D started from the accepted AI-1A, AI-1B, and AI-1C contracts. No new AI product surface was added. Paid calls were not enabled. `backend/.env` was not edited. `AI_LIVE_CALLS_AUTHORIZED` was not changed.

## Chat path

Customer and guest chat remains `POST /api/v1/ai/sessions/{token}/chat`. `ShoppingAssistantService` resolves the catalog before any model text is shown. `LiveConversation` may call an OpenAI-compatible provider only when all of these are true: `AI_PROVIDER=openai`, `OPENAI_ENABLED=true`, an API key is present, and `AI_LIVE_CALLS_AUTHORIZED=true`. Otherwise the reply is the deterministic sandbox sentence and `live_model_called` stays false.

Catalog tools are `search_products` and `compare_products`, capped by `shopmind.ai.limits.max_products` (8). They do not accept SQL. `CatalogGrounding` is the source of product id, slug, price, and stock. `IntentExtractionService` and `ProductQueryService` still build the retrieval filters. Session shopping filters are stored so a short follow-up such as “only black” or “size M” can reuse the previous query.

## Persistence

Sessions and messages stay on the existing AI tables. Usage rows stay on `ai_usage_logs`. Feature flags stay in the `settings` table, group `ai`. Provider name, model, token limits, timeout, session budget, rate limit, catalog result limit, live-call authorization, and price-per-million values stay in server config. No new table was added.

## Admin

Staff AI routes remain under `/api/v1/staff/ai` with `auth:sanctum` and `staff:ai.view`. Config writes require `staff:ai.manage`. Before this checkpoint the feature flags were stored and displayed, but the public AI endpoints did not read them. They now do. The dashboard previously mixed provider status with counts that were not labeled when a metric was absent. It now shows persisted counts and the literal “Not available” for untracked or unpriced metrics.

## Concierge

The storefront panel is the AI-1B implementation of `Design/AI Concierge/contextual_floating_ai_shopping_concierge_assistant.html`. Camera and microphone stay disabled. Local session state is `shopmind.ai.concierge.v1`. The panel does not invent customer names, locations, or orders.

## What was already true and stayed true

- Sandbox text is labeled sandbox and is not reported as a live model call.
- Estimated cost stays null unless both input and output price configs are numeric.
- The per-minute limiter is in-memory for the request, not a persisted event log.
- Cart add still reloads the variant and requires an active variant. It does not reserve stock. That commerce rule was not changed.
