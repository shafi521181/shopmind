# AI-1C usage controls

Each chat logs the existing `AiUsageLog` row: endpoint, provider, sandbox flag, status, latency, prompt tokens, completion tokens, catalog fallback, and injection flag.

The log meta now also stores:

- `live_model_called`
- `fallback_reason`
- model name, only when the reply shown to the customer came from the model
- `estimated_cost_minor`, or null

The chat payload `usage` object repeats model, prompt tokens, completion tokens, total tokens, and `estimated_cost_minor`.

Cost is calculated only when both `AI_PRICE_INPUT_PER_MILLION_MINOR` and `AI_PRICE_OUTPUT_PER_MILLION_MINOR` are numeric. Otherwise the field is null. No token price is assumed.

Session token totals still increment on the assistant message. The next turn returns `ai_token_budget` when `tokens_used` reaches `token_budget`. Message count and idle expiry are unchanged.

Tool rounds default to 3 and can be set with `AI_MAX_TOOL_ROUNDS`. Output tokens default to 400. The model receives at most eight grounded cards, not the catalog.
