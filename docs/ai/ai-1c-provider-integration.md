# AI-1C provider integration

## When a live model runs

All of these must be true:

- `AI_PROVIDER=openai` or the session was created with the OpenAI provider
- `OPENAI_ENABLED=true`
- `OPENAI_API_KEY` is set in the server environment
- `AI_LIVE_CALLS_AUTHORIZED=true`

Anything else keeps the AI-1A catalog sentence. `live_model_called` is false. `provider_mode` is `sandbox`.

## Configuration

Server environment only. See `backend/.env.example`.

| Variable | Role | Default |
| --- | --- | --- |
| `AI_PROVIDER` | `sandbox` or `openai` | `sandbox` |
| `AI_LIVE_CALLS_AUTHORIZED` | Permission to spend on a model call | `false` |
| `OPENAI_ENABLED` | Provider switch | `false` |
| `OPENAI_API_KEY` | Server secret | empty |
| `OPENAI_MODEL` | Model name sent to the provider | `gpt-4o-mini` |
| `OPENAI_BASE_URL` | OpenAI-compatible base URL | `https://api.openai.com/v1` |
| `OPENAI_TIMEOUT` | Seconds | `20` |
| `OPENAI_MAX_RETRIES` | Extra attempts after a 5xx | `2` |
| `OPENAI_MAX_OUTPUT_TOKENS` | Completion cap | `400` |
| `AI_MAX_TOOL_ROUNDS` | Tool-call depth | `3` |
| `AI_PRICE_INPUT_PER_MILLION_MINOR` | Optional cost input | empty |
| `AI_PRICE_OUTPUT_PER_MILLION_MINOR` | Optional cost output | empty |

The storefront and admin never receive the key. Logs record `http_401`, `http_429`, `timeout`, or an exception class. They do not record the key or the response body.

## Reply path

1. Save the customer message.
2. Map the utterance and merge session shopping context.
3. Retrieve published products through the existing catalog services.
4. If live calls are authorized, `LiveConversation` sends the system instructions, the bounded history, and the verified cards.
5. Tool calls stay inside `CatalogToolService`.
6. A model price or product id that is not in those cards is dropped. The customer sees the catalog sentence and `fallback_reason`.
7. On timeout, HTTP 401/403, HTTP 429, an empty reply, or a tool-loop cap, the customer message stays stored and the catalog sentence is the answer.

`fallback_reason` values: `live_calls_not_authorized`, `missing_credentials`, `invalid_credentials`, `provider_timeout`, `provider_rate_limited`, `provider_unavailable`, `invalid_model_response`, `empty_model_response`, `invented_price`, `invented_product`, `tool_loop_limit`.

The concierge says "Live model. Prices and stock are from the catalog." only when `live_model_called` is true. A fallback says the live model was not used, and names the reason.
