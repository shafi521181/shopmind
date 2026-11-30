# AI-1A session contracts

Existing routes are unchanged:

- `POST /api/v1/ai/sessions`
- `GET /api/v1/ai/sessions/{token}`
- `POST /api/v1/ai/sessions/{token}/chat`
- `POST /api/v1/ai/sessions/{token}/stream`
- `POST /api/v1/ai/sessions/{token}/escalate`
- `POST /api/v1/ai/sessions/{token}/close`

## Ownership

`AiSessionService::start` stores `user_id` only from `Shopper::customer()`. A staff session gets `user_id` null. PHPUnit confirmed a support user’s new session has a null owner and receives 403 `ai_session_forbidden` on a customer’s session.

A customer can continue only their own session. Another customer receives 403. A customer cannot take over a guest token. A guest token is the secret for that guest session; it is not a customer id.

Idle expiry is `shopmind.ai.limits.session_idle_minutes` (default 180). A session whose `last_activity_at` is older is set to `expired` and chat returns 422 `ai_session_expired`.

Message body max remains 4000 characters. `throttle:ai` remains 20 requests per minute per user id and IP.

## Chat response

`POST .../chat` now returns, in addition to the previous keys:

| Field | Meaning |
| --- | --- |
| `session_token` | Session identifier |
| `message_id` | Assistant `ai_messages.id` |
| `message` | Deterministic catalog sentence when the provider is sandbox |
| `products[]` | Grounded cards only |
| `provider_mode` | `sandbox` or `openai` |
| `live_model_called` | False unless OpenAI `complete()` ran |
| `sandbox_response` | The sandbox provider sentence, separate from `message` |
| `follow_ups` | Static prompts, no product claims |
| `error` | Set when a tool such as product QA lacks an id |
| `timing.catalog_ms` | Time through retrieval, before the provider call |
| `timing.provider_ms` | Provider call. Sandbox is local |

Prices inside `products` are copied from catalog rows. A live completion, if one is ever enabled, is not allowed to replace those prices.
