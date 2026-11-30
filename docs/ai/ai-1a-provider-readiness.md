# AI-1A provider readiness

## Sandbox

`SandboxAiProvider::complete` is unchanged: one fixed English or Bangla sentence, zero tokens, no HTTP. Chat no longer uses that sentence as the shopping answer. The answer is built from the grounded product list. The fixed sentence is returned as `sandbox_response`. `live_model_called` is false. `provider_mode` is `sandbox`.

PHPUnit with `Http::preventStrayRequests()` passed a grounded chat, so no outbound model call was made.

## OpenAI

`OpenAiProvider` is available only when `shopmind.ai.openai.enabled` and `shopmind.ai.openai.api_key` are both set. Otherwise `AiProviderManager::preferred()` returns sandbox. `start` also replaces an unavailable driver with sandbox.

Request timeout, model, base URL, and retry count come from config (`OPENAI_TIMEOUT` default 20, `OPENAI_MODEL` default `gpt-4o-mini`, `OPENAI_MAX_RETRIES` default 2). Usage rows still store prompt and completion token counts. Those counts are 0 for sandbox. There is no currency cost ledger.

Failed OpenAI calls now throw `OpenAI request failed.` with code `ai_provider_timeout`. The raw exception text is not returned to the client. The log stores the exception class or `http_{status}` only.

This checkpoint did not set a key and did not call the API.

## Required before AI-1C

1. A server-side `OPENAI_API_KEY` and `OPENAI_ENABLED=true`. Never a `NEXT_PUBLIC_` or `VITE_` key.
2. Explicit permission to spend on that model.
3. A test that stubs HTTP and asserts a live completion cannot overwrite `price_amount_minor`.
4. A decision on whether stream may call the same model. `streamChat` still uses `preferred()`, which stays sandbox until the key is enabled.
