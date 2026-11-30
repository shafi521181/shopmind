# AI-1C final report

## 1. Provider architecture

Chat still uses `POST /api/v1/ai/sessions/{token}/chat`. `ShoppingAssistantService` retrieves the catalog first. `LiveConversation` calls the OpenAI-compatible provider only when live calls are authorized. `CatalogToolService` runs the allowlisted tools. `CatalogGrounding` remains the source of product cards. Sandbox mode still returns the catalog sentence, with the sandbox sentence kept in `sandbox_response`.

## 2. Configuration status

Live calls are off. The flag `AI_LIVE_CALLS_AUTHORIZED` defaults to false. A key without that flag does not call the provider. Admin config exposes `live_calls_authorized` and does not expose the key. This workspace has no key in `backend/.env`.

## 3. Model configuration

`OPENAI_MODEL` defaults to `gpt-4o-mini`. The name is sent only on an authorized call. This checkpoint did not verify that a provider account can serve that model.

## 4. Catalog tools

`search_products` and `compare_products`. Arguments are validated. Results are capped at 8 published products. There is no SQL tool.

## 5. Product grounding

Returned products keep the database id, slug, title, price, availability, and variants. A model price that is not on those cards, or a product id that is not on those cards, replaces the model sentence with the catalog sentence.

## 6. Multi-turn conversation

The session stores the last shopping filters. "Only black ones." and "Do you have size M?" keep the earlier shirt query and ৳3,000 budget. The automated case ends on the black size-M product only.

## 7. Bangla and English

Bangla, English, and mixed utterances were tested with mocked model text. Catalog filters still come from the existing lexicon. The model is instructed to answer in the customer's language.

## 8. Security tests

Invalid credentials, injection text in a product summary, invalid tool arguments, and cross-customer access were tested. The summary was not sent to the model. The other customer received 403.

## 9. Prompt injection

`PromptInjectionGuard` still flags the customer message. Tool arguments with SQL patterns are rejected. Product summaries are omitted from the model payload.

## 10. Usage and cost

The reply includes model, token counts, and `estimated_cost_minor`. Cost is null unless both per-million prices are configured. The fixture with both prices set produced 25 minor units. Session token budget still stops the next turn.

## 11. Provider failure handling

Missing credentials, HTTP 401, timeout, HTTP 429, empty output, and the tool-loop cap keep the customer message and return catalog text with `live_model_called` false.

## 12. Frontend

The concierge layout is unchanged. The status line says a live model was used only when `live_model_called` is true. A fallback names the reason. Camera and microphone stay disabled. Catalog AI drafts are labeled sandbox because that screen does not call a model.

## 13. Automated test results

Laravel: 241 tests, 2438 assertions, passed. Storefront typecheck, Vitest (131), and production build passed. ESLint has the same 3 warnings and 0 errors. Details are in `docs/ai/ai-1c-test-results.md`.

## 14. Live provider verification

Blocked. No API key is configured and this checkpoint did not authorize a paid call. Mocked tests are not live verification.

## 15. Remaining blockers

- Live acceptance needs a server-side key, `OPENAI_ENABLED=true`, `AI_PROVIDER=openai`, and `AI_LIVE_CALLS_AUTHORIZED=true`, plus a named model the account can call.
- The five storefront regressions listed in the test report are unchanged.
- Estimated cost stays empty until real per-million prices are configured. Do not invent them.

## 16. Readiness for AI-1D

The concierge can explain grounded catalog results with a live model once credentials and the authorization flag are set. AI-1D was not started. Visual search, demand forecasting, social integrations, payment accounting, and inventory reservation were not changed. Nothing was deployed or committed.
