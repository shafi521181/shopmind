# AI-1D admin dashboard

The AI dashboard reads `GET /api/v1/staff/ai/config` and `GET /api/v1/staff/ai/usage/summary`. Both require a staff session with `ai.view`. An unauthenticated call is 401.

## Shown from persisted or server config

| Item | Source | Empty case |
| --- | --- | --- |
| Configured provider and model | Server config | The configured value |
| Live-call authorization | `AI_LIVE_CALLS_AUTHORIZED` | Shown as not authorized when false |
| API key presence | Boolean only | “Unavailable (no API key)” when no key is configured. The key itself is never returned |
| Session count | `ai_sessions` | 0 |
| Message count | `ai_messages` | 0 |
| Total, successful, and failed requests | `ai_usage_logs.status` | 0 |
| Provider request count | Rows with `is_sandbox` false | 0 |
| Prompt, completion, and total tokens | Usage columns | 0 |
| Catalog and provider latency | Average of `meta.catalog_ms` and `meta.provider_ms` on rows written after this checkpoint | “Not available” when no sample exists |
| Estimated cost | Sum of `meta.estimated_cost_minor` only when both price-per-million settings are numeric | “Not available”, and the API field is null |
| Rate-limit events | Not stored | Always “Not available”. The API field is null |

Successful means `status = ok`. Catalog sandbox answers, including honest no-match and provider fallback text, remain `ok` because a catalog reply was returned. Provider failures that still return that fallback are not counted as failed requests. Failed means a usage row whose status is not `ok`.

## Session inspect

List and detail responses mask `session_token` to the first four and last four characters. Shopping `context` and the customer email are removed before the response. Message content remains for staff with `ai.view` because the existing inspect drawer shows the transcript. Ordinary customers cannot call these routes.

## Verification

`AiAdminReadinessTest` checks the 401, the absence of `api_key`, `live_calls_authorized = false`, null cost without prices, a summed cost when both prices are set, masked tokens, and omitted context. `AiDashboardPage.test.tsx` still asserts “Unavailable (no API key)” and that no `sk-` secret is rendered. Admin Vitest: 33 files, 129 tests, all passed. Admin production build passed.
