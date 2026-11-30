# Checkpoint K — AI Provider Readiness

**No AI API keys invented or committed. No browser-side keys.**

## Actual provider stack

| Provider | Status | Notes |
|----------|--------|-------|
| `sandbox` | **Implemented** (default) | Catalog facts from MySQL; labeled sandbox |
| `openai` | **Implemented** (server-side) | `OpenAiProvider` Chat Completions; gated by `OPENAI_ENABLED` + `OPENAI_API_KEY` |
| Unavailable | **Implemented** | Returned when openai selected but not configured |

Manager: `AiProviderManager` — prefers OpenAI when configured; **falls back to sandbox** rather than breaking shopping UX.

## Required configuration (live OpenAI)

| Variable | Role |
|----------|------|
| `AI_PROVIDER=openai` | Select provider |
| `OPENAI_ENABLED=true` | Gate |
| `OPENAI_API_KEY` | Secret |
| `OPENAI_MODEL` | Default `gpt-4o-mini` |
| `OPENAI_BASE_URL` | Default OpenAI API |
| `OPENAI_TIMEOUT` | Default 20s |
| `OPENAI_MAX_RETRIES` | Default 2 |
| `AI_RATE_LIMIT_PER_MINUTE` | Default 20 |
| `AI_TOKEN_BUDGET` | Default 8000 |

Optional: Meilisearch retrieval via `MEILISEARCH_*` (MySQL remains authority for price/stock).

## Safety properties (code)

- Forbid order/payment actions via AI (`forbid_order_actions` / `forbid_payment_actions`)  
- Prompt injection hardening covered by Phase29 security tests  
- Storefront uses adapters / fixtures flags — **never** `NEXT_PUBLIC_` AI secrets  
- Confidence not claimed as statistically calibrated

## Production activation steps (prepared, not executed)

1. Provision OpenAI project key in secrets manager.  
2. Set server-only env on API host.  
3. Keep storefront `NEXT_PUBLIC_USE_AI_FIXTURES=false`.  
4. Validate rate limits and timeouts under load.  
5. Monitor `ai` throttle + provider errors in logs.  
6. Rollback: set `AI_PROVIDER=sandbox` / `OPENAI_ENABLED=false`.

## Gate status

**BLOCKED** for live AI — production API key absent.  
**Prepared:** sandbox path works without keys; OpenAI adapter exists and is activatable when credentials are supplied.
