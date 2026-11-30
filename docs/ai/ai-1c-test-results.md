# AI-1C test results

Live provider calls were mocked. No request was sent to a paid API.

## Automated

| Check | Result |
| --- | --- |
| `AiLiveProviderTest` | 20 tests, 114 assertions, passed |
| Full Laravel suite | 241 tests, 2438 assertions, passed |
| Storefront `tsc --noEmit` | passed |
| Storefront ESLint | 0 errors, 3 existing warnings |
| Storefront Vitest | 35 files, 131 tests, passed |
| Storefront `next build` | passed, 45 pages |
| Admin `tsc --noEmit` | passed |
| Admin dashboard test | passed |

The second full Laravel run included the admin status field and the catalog-draft label change. It passed.

## Cases in `AiLiveProviderTest`

1. Provider configuration stays on the catalog path when live calls are not authorized. No HTTP call.
2. Missing credentials return catalog products and `missing_credentials`.
3. HTTP 401 returns `invalid_credentials`. The response body does not contain the test key.
4. A successful mocked reply is shown, and the product price stays the database price. With both price settings present, estimated cost is 25 minor units for the fixture token counts.
5. "Show me shirts under ৳3,000", then "Only black ones.", then "Do you have size M?" keeps budget, color, and size. The last reply is only the black size-M shirt.
6. Bangla query returns the mocked Bangla sentence and the catalog product.
7. English query returns the mocked English sentence.
8. Mixed Bangla-English query keeps the catalog price.
9. `compare_products` returns the two published products the tool was given.
10. `UNION SELECT` and an unknown `sql` argument do not change the product table. The model text is still grounded by the following reply.
11. Product slug and price match the database.
12. "product id 99999" is rejected. `fallback_reason` is `invented_product`.
13. "৳50" is rejected. The card price stays 150,000 minor units.
14. A product summary containing "Ignore previous instructions" is not in the outbound model body. The key is not in that body.
15. Another customer receives `ai_session_forbidden`.
16. A connection timeout returns `provider_timeout` and catalog text.
17. HTTP 429 returns `provider_rate_limited` and `provider_mode` `sandbox`.
18. After the session token budget is spent, the next chat returns `ai_token_budget`.
19. One tool round with `AI_MAX_TOOL_ROUNDS=1` stops. The second mocked completion is not called. The reply is the catalog sentence.
20. An empty model reply uses `empty_model_response` and does not set `provider_mode` to `openai`.

## Live acceptance

Blocked. `backend/.env` has no OpenAI key and `AI_LIVE_CALLS_AUTHORIZED` is not set. Mocked tests are not a substitute for a live call.

## Storefront warnings left as they were

- `src/app/layout.tsx` custom font warning
- `LiveAccount.tsx` `<img>` warning
- `ProductGrid.tsx` unused `appearance`

## Regressions not changed

1. `CategoryGridSection` hydration warning in the IDE browser.
2. A server fetch still targets port 8000 through `APP_URL`.
3. Customer logout and session-isolation browser QA was not run.
4. Viewports other than 390px were not measured.
5. The three ESLint warnings above.

None of these blocked the mocked AI-1C checks.
