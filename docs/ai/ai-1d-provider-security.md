# AI-1D provider security

Live calls stay blocked. All four requirements are still unmet on this machine, and none were switched on:

- `AI_PROVIDER=openai`
- `OPENAI_ENABLED=true`
- `OPENAI_API_KEY` present
- `AI_LIVE_CALLS_AUTHORIZED=true`

`live_model_called` is true only after a successful live provider response that is the text shown to the shopper. Sandbox and mocked replies stay `provider_mode = sandbox` and `live_model_called = false`. The browser status line confirmed that wording for the new guest turn.

## Failure cases

These are covered by the AI-1C provider tests and were not weakened:

| Case | Expected fallback |
| --- | --- |
| Missing or invalid credentials | `missing_credentials` or `invalid_credentials` |
| HTTP 401 | `invalid_credentials` |
| HTTP 429 | `provider_rate_limited` |
| Timeout | `provider_timeout` |
| Empty body | `empty_model_response` |
| Malformed tool arguments or invalid JSON | `invalid_model_response` |
| Tool rounds above the cap | `tool_loop_limit` |
| Session token budget exhausted | budget fallback, no further provider call |
| Model names a product or price that grounding rejects | `invented_product` or `invented_price` |
| Prompt that tries to override catalog rules | `PromptInjectionGuard` flags the turn; tools still cannot run SQL |

The model cannot change prices, stock, or orders. Tools only search or compare published catalog rows. A SQL-shaped argument is not executed. Another customer’s session token is rejected. Staff routes require `ai.view` / `ai.manage`. The config payload has no `api_key` field.

No failed security scenario in the automated suite was left red. The full PHPUnit run after these edits was 246 tests, 2479 assertions, OK. Browser prompt-injection was not typed into the live concierge in this pass; the automated guard is the evidence.
