# AI-1C provider audit

AI-1C reuses the AI-1A chat route and the AI-1B concierge. No second chat endpoint was added.

## What already existed

- `AiLlmProvider` with `complete()` and `stream()`, including a tools option.
- `SandboxAiProvider` returns a fixed sentence and does not query a model. Chat still answers from the catalog.
- `OpenAiProvider` posts to `/chat/completions` with the server key. Failures were collapsed into one timeout error.
- `AiProviderManager::preferred()` used OpenAI whenever the provider was `openai` and a key was set.
- `ShoppingAssistantService::chat` could send that completion straight to the customer, without a tool allowlist or a price check.
- `streamChat` could stream provider text before catalog grounding.
- Sessions, ownership, idle expiry, injection flagging, and `CatalogGrounding` cards stay as built in AI-1A/AI-1B.
- Admin AI settings already return `api_key_configured` and never the key. `AiProvidersPage` showed "Ready" when a key existed.

## What AI-1C changed

- Live calls require `AI_LIVE_CALLS_AUTHORIZED=true` in addition to `OPENAI_ENABLED` and `OPENAI_API_KEY`.
- `preferred()` stays on the sandbox provider unless that flag is true.
- Chat answers from the model only after catalog cards are attached and the reply is checked.
- Streaming yields the same grounded chat reply. It does not stream raw model tokens.
- Provider HTTP status is split into invalid credentials, rate limit, timeout, and invalid response.
- Admin config now includes `live_calls_authorized`. The providers page says "Key set, live calls off" until the flag is true.
- Catalog AI drafts in `ProductAiAssistService` stay template text and are labeled `sandbox`. That path does not call a model.

## Credentials in this workspace

`backend/.env` has no `OPENAI_API_KEY`, `OPENAI_ENABLED`, or `AI_LIVE_CALLS_AUTHORIZED` entry. Live acceptance is blocked. No key was created and no request was sent to a provider.
