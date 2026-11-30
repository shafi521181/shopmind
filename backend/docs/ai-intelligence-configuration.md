# AI Intelligence Configuration

## Defaults (safe local / CI)

```env
AI_PROVIDER=sandbox
OPENAI_ENABLED=false
OPENAI_API_KEY=
MEILISEARCH_ENABLED=false
MEILISEARCH_HOST=http://127.0.0.1:7700
MEILISEARCH_KEY=
AI_RATE_LIMIT_PER_MINUTE=20
AI_STREAMING_ENABLED=true
AI_DEFAULT_LOCALE=en
```

## Enabling OpenAI

1. Set `OPENAI_API_KEY` (server `.env` only — never `NEXT_PUBLIC_*` / `VITE_*`).
2. Set `OPENAI_ENABLED=true` and `AI_PROVIDER=openai`.
3. If OpenAI is unavailable, session start prefers sandbox so classic shopping still works.

## Enabling Meilisearch

1. Run Meilisearch and create a `products` index with fields used by filters (`id`, `category_slug`, `brand_slug`, `price_amount_minor`, searchable name/summary).
2. Set `MEILISEARCH_ENABLED=true` and host/key.
3. Hits are product IDs only — prices/specs are always re-loaded from MySQL.

## Guarantees

- No invented catalog facts
- No order/payment actions from AI
- `confidence_calibrated` is always `false` unless a real calibrated model is introduced later
- Rate limit: `throttle:ai`
