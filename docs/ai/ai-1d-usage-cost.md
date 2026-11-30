# AI-1D usage and cost

Usage rows record prompt tokens, completion tokens, total tokens, latency, sandbox flag, and endpoint. New chat rows also store `meta.catalog_ms` and `meta.provider_ms`. Older rows have no latency sample, so the dashboard average is “Not available” until a new chat writes one.

Estimated cost is calculated only when both `AI_PRICE_INPUT_PER_MILLION_MINOR` and `AI_PRICE_OUTPUT_PER_MILLION_MINOR` are numeric. The summary then sums `meta.estimated_cost_minor`. If either price is missing, `estimated_cost_minor` is null even when a fixture stored a cost of 25. `AiAdminReadinessTest` asserts both sides: null without prices, and 25 when both prices are set. No real API invoice was used.

Rate-limit events are not written to a table. The dashboard says “Not available” and the API returns null. The limiter itself is unchanged: name `ai`, keyed by user id or IP, default 20 requests per minute. The concierge already shows a countdown on HTTP 429. That countdown was not triggered in the browser this pass.

The session token budget and the tool-round cap still stop a conversation from issuing unbounded provider calls. With live calls unauthorized, those caps are exercised by mocked provider tests, not by a paid loop.
