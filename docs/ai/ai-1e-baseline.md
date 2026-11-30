# AI-1E baseline

Recorded before any AI-1E code change. The shared database is MySQL `shopmind ai`. PHPUnit uses sqlite `:memory:` and does not touch that database.

## Runtime

- API: Apache on http://127.0.0.1:8001
- Storefront: http://127.0.0.1:3000
- Admin: http://127.0.0.1:5174
- `APP_ENV=local`, `APP_DEBUG=true`, `APP_URL=http://127.0.0.1:8000`
- Cache, session, and queue drivers are `database`
- AI provider resolves to `sandbox`. `OPENAI_ENABLED` is false. `AI_LIVE_CALLS_AUTHORIZED` is false.
- Storefront API base is `http://127.0.0.1:8001/api/v1`

## Catalog contract already in code

`Product::scopePublished` requires status `published`, a non-null `published_at`, and `published_at <= now()`. Public search also requires `search_visibility` null or true. Drafts are excluded. `ProductMedia::url()` uses `Storage::disk('public')->url()`, and that disk URL is `APP_URL/storage`.

Cart add, before this checkpoint, required an active variant and did not check publication. It does not reserve stock.

## What was not changed

`backend/.env` was not edited. No product was published. The database was not reseeded. No OpenAI call was made.
