# AI-1D provider settings

The Providers screen cannot turn live calls on. There is no control that looks like a live-provider switch while `AI_LIVE_CALLS_AUTHORIZED` is false.

## Authority

| Setting | Where it lives | Admin can write it |
| --- | --- | --- |
| Provider | Environment / `shopmind.ai` | No |
| Model | Environment / `shopmind.ai` | No |
| API key | Environment only | No. Never displayed, never returned, never logged by these responses |
| Live-call authorization | Environment, default false | No |
| Output token limit | Environment | No. Shown read-only |
| Request timeout | Environment | No. Shown read-only |
| Session token budget | Environment | No. Shown read-only |
| Requests per minute | Environment (`RateLimiter` name `ai`) | No. Shown read-only |
| Catalog result limit | Environment | No. Shown read-only |
| `assistant_enabled` | `settings` group `ai` | Yes, with `ai.manage` |
| `semantic_search_enabled` | `settings` group `ai` | Yes, with `ai.manage` |
| `recommendations_enabled` | `settings` group `ai` | Yes, with `ai.manage` |
| `catalog_ai_enabled` | `settings` group `ai` | Yes, with `ai.manage` |
| Review-summary flag | `settings` group `ai` | Stored only. No public endpoint reads it, and none was added |

Missing feature rows default to enabled so a fresh database matches the previous behavior. A stored `false` now blocks the matching public action with `403` and `ai_feature_disabled`. Classic catalog browse is not blocked.

`AiFeatureGate` is used by session start, chat, and stream (`assistant_enabled`), `/ai/search` (`semantic_search_enabled`), recommendations (`recommendations_enabled`), and catalog draft suggestions (`catalog_ai_enabled`). None of these flags can set `AI_LIVE_CALLS_AUTHORIZED`.

`backend/.env` was not modified. No `OPENAI_*` keys were created. No request was sent to `api.openai.com`.
