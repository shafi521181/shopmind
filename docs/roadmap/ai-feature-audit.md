# AI feature audit

Audit date: 2026-11-20.

Default provider is sandbox (`AiProviderManager` uses `config('shopmind.ai.default_provider', 'sandbox')`). If the selected driver is unavailable, the manager falls back to sandbox so shopping UX does not fail. Sandbox text is deterministic. `SandboxAiProvider::complete` returns one fixed English or Bangla sentence and does not call a network.

Live provider: `OpenAiProvider` calls Chat Completions only when `shopmind.ai.openai.enabled` and `shopmind.ai.openai.api_key` are set. Otherwise it throws `ai_provider_unavailable`. Product assist returns a credentials reason instead of fabricated copy (`ProductAiAssistService`).

This audit did not read `.env` AI keys and did not call OpenAI.

## Feature matrix

| Feature | Provider | Backend | Endpoint | Admin | Storefront | Prompt check | Usage | Fallback | Tests | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| Shopping assistant | Sandbox default; OpenAI optional | `ShoppingAssistantService` | `POST /api/v1/ai/sessions`, chat, stream, escalate, close | `ai/providers`, `ai/sessions`, `ai/usage` | `/ai` with AI fixtures flag | `PromptInjectionGuard` used by search; assistant path uses provider | `AiUsageMonitor` stores `is_sandbox` | Sandbox | Feature tests exist from the AI checkpoint; not re-run this audit | PARTIAL |
| Semantic search | Intent service plus Meilisearch or MySQL | `SemanticSearchService` | `GET /api/v1/ai/search` | `ai/search` | Storefront search is catalog keyword search | `PromptInjectionGuard::inspect` | Usage monitor | Classic catalog retrieval | Not re-run | PARTIAL |
| Product descriptions | OpenAI or refusal | `ProductAiAssistService` | Staff product `ai-suggest` | Product editor action | None | Not re-read | Usage when a live call happens | Explicit unavailable reason | Not re-run | PARTIAL |
| Recommendations | Same as search | `RecommendationService` | `POST /api/v1/ai/recommend` | `ai/recommendations` | Not proven | Via search guard | Sandbox flag on the row | Catalog filters | Not re-run | PARTIAL |
| Compare / advise / product ask | Same stack | `AiSearchController` | `/ai/compare`, `/ai/advise`, `/ai/products/{id}/ask` | Sessions | `/compare` unverified | Shared | Shared | Sandbox | Not re-run | PARTIAL |
| Review summary | None | No service | None | Review moderation only | None | — | — | — | — | NOT STARTED |
| Demand forecasting | None | No service | None | Inventory alerts are not a forecast | None | — | — | — | — | NOT STARTED |
| Visual search | None | No service | None | None | None | — | — | — | — | NOT STARTED |
| Fraud scoring | None | No service | None | None | None | — | — | — | — | NOT STARTED |
| Inbox AI reply | Sandbox assistant | Conversation `ai-mode`, suggestion approve/reject | Staff conversation routes | `ai/approvals`, inbox | None for social | Shared assistant | Shared | Cannot send on blocked channels | Not re-run | PARTIAL |

## Controls

- Credentials stay server-side. `OpenAiProvider` documents that the key is not for the browser.
- Admin config status is `GET/PATCH /api/v1/staff/ai/config` with `ai.view` / `ai.manage`.
- Usage and incidents have admin screens.
- There is no separate cost ledger beyond usage rows. Token cost in currency was not verified.
- Privacy: prompts can include customer text. Retention settings exist as an admin screen (`admin/settings/retention`) and were not inspected.
- Automated tests were not executed in this audit. Prior AI checkpoint tests are claims until re-run.

An AI menu is not a completed model feature. Sandbox answers are a safe fallback, not a live assistant.
