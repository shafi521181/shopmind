# Checkpoint H — AI Verification

## Implemented surfaces

| Capability | Entry | Notes |
|------------|-------|-------|
| AI Shopping Assistant | `/ai`, floating `/ai/floating` | Session + stream; Bangla hint covered in unit tests |
| AI Search | `/search` | DesignView + service tests |
| Recommendations | `ai_recommendation` section | Session → `POST /ai/recommend` → catalog slug resolve |
| Product Comparison | `/compare` | Matrix helper + AI compare service tests |
| Fallback | Featured catalog | Explicitly labeled **not personalized AI** |

## Tests

```text
storefront: npm test -- --run   # includes ai-assistant, ai-search, ai-compare, sanitize-ai-text
backend: Phase28 ai assisted discovery; Phase29 prompt injection guard
```

## Behaviors verified

- Anonymous session start throttled (`throttle:ai`).
- Authenticated paths available via Sanctum where required.
- Prompt injection patterns flagged/sanitized.
- No invented stock/pricing claims in AI copy sanitizers.
- Fallback UI sets `data-ai-mode` to `fallback` with featured-catalog disclaimer (Checkpoint G retained).

## Not production-ready without credentials

- Live OpenAI / model provider keys.
- Live Meilisearch-backed discovery (if configured).

Do **not** market unimplemented personalization as live AI.
