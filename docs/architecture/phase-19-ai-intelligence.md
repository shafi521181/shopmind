# Phase 19 — ShopMind AI Intelligence Engine

**Date:** 2026-11-16  
**STOP after this phase.**

## Architecture

| Layer | Role |
|-------|------|
| Laravel | Orchestration, auth, grounding, rate limits |
| OpenAI | Server-side LLM only when credentials enabled |
| Meilisearch | Indexed retrieval (optional); SQL fallback always |
| MySQL | Authority for products, prices, specs |
| Redis | Supported for cache/queue/rate-limit backends |

## Critical rules

- AI **cannot invent** products, specs, prices, availability, reviews, or warranties.
- AI **cannot** place orders or initiate payments.
- Relevance scores are **not** calibrated confidence.
- Classic catalog search fallback when AI/index unavailable.
- Prompt injection patterns flagged; card PANs redacted from context.

## Services

- Shopping assistant (`ShoppingAssistantService`)
- NL search + intent → filters (`IntentExtractionService`, `SemanticSearchService`)
- Compare / recommend / advise / product QA
- Support routing → CRM ticket (`ai_escalation`)
- Usage + evaluation (`AiUsageMonitor`, `AiEvaluationService`)

## Providers

| Driver | Behavior |
|--------|----------|
| `sandbox` (default) | Deterministic; catalog via MySQL |
| `openai` | Live only if `OPENAI_ENABLED` + `OPENAI_API_KEY` |
| Meilisearch | Used when enabled; empty/error → SQL fallback |

## APIs

- `POST /api/v1/ai/sessions`, chat, stream, escalate, close
- `GET /api/v1/ai/search`, `POST` recommend/compare/advise
- `POST /api/v1/ai/products/{id}/ask`
- Staff: `/api/v1/staff/ai/usage`, `/evaluations`

## Config

See `backend/docs/ai-intelligence-configuration.md` and `shopmind.ai`.

## Verification (2026-11-16)

| Check | Result |
|-------|--------|
| Migrate | `2026_11_16_051700_enhance_ai_intelligence_phase_19` applied |
| Feature tests | `AiIntelligenceTest` — 8 passed (grounding, budget NL search, compare, recommendations, BN/QA, injection+escalation, eval RBAC, OpenAI→sandbox fallback) |
| Full suite | **82 passed (499 assertions)** |
| Config | `backend/docs/ai-intelligence-configuration.md` |
| OpenAPI | `backend/docs/openapi-ai-intelligence.yaml` |

**Phase 19 complete. Stop here — do not start Phase 20+.**
