# Checkpoint M7 — AI Operations Center

## Centralized Governance & Honest Availability
- **Provider Health & Feature Toggles (`GET/PATCH /api/v1/staff/ai/config`)**:
  - Reports honest availability for OpenAI-compatible LLM (`ready` vs `unavailable`) and Meilisearch (`ready` vs `fallback_sql`) without ever returning `api_key`, `organization`, or secrets.
  - Persists runtime toggles in `settings` (`group = 'ai'`): `assistant_enabled`, `semantic_search_enabled`, `recommendations_enabled`, `review_summary_enabled`, `catalog_ai_enabled` (requiring `ai.manage`).
- **Usage & Token Telemetry (`GET /api/v1/staff/ai/usage`, `GET /api/v1/staff/ai/usage/summary`)**:
  - Uses exact DB columns (`endpoint`, `provider`, `model`, `status`, `latency_ms`, `prompt_tokens`, `completion_tokens`, `error_code`, `occurred_at`) and aggregated `by_endpoint` counts. Never estimates or invents USD billing costs.
- **Approval Queues (`AiApprovalsPage.tsx`)**:
  - Tab 1: Support AI reply suggestions (`approve` / `reject` via `staff:tickets.manage|ai.manage`) with editable draft modal.
  - Tab 2: Catalog AI description/SEO drafts (`GET /staff/ai/catalog-drafts`) linking directly to Product Editor.
- **Semantic Search Intents (`GET /api/v1/staff/ai/search-intents`)**: Paginated inspection of `ai_search_intents` (`raw_query`, `locale`, `extracted`, `mapped_filters`, `source`).
- **Safety & Error Incidents (`ai_incidents` table)**:
  - Additive `ai_incidents` table (`AiIncident` model) with `GET /staff/ai/incidents` and `POST /staff/ai/incidents/{incident}` (`acknowledged` / `resolved` / `dismissed` + resolution note, requiring `ai.manage`).
- **Quality Evaluations & Conversations**: Fixed `total_cases` / `passed_cases` mapping on `AiEvaluationsPage.tsx` and added drawer transcripts + server pagination on `AiSessionsPage.tsx`.
