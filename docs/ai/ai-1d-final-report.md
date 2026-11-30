# AI-1D final report

Date: 20 Nov 2026. Public deployment was not performed. `backend/.env` was not modified. `AI_LIVE_CALLS_AUTHORIZED` remains false. No request was sent to a paid model API. No commit was created.

## 1. Existing AI architecture

Chat is still `POST /api/v1/ai/sessions/{token}/chat`. Catalog retrieval runs first. A live model runs only when provider, enabled flag, API key, and `AI_LIVE_CALLS_AUTHORIZED` are all set. Otherwise the shopper sees the sandbox catalog sentence and `live_model_called` is false. Tools are search and compare only. Grounding owns ids, slugs, prices, and stock. Details: `docs/ai/ai-1d-existing-system-audit.md`.

## 2. Admin dashboard

The dashboard shows provider, model, live-call authorization, key presence without the key, session count, message count, request totals, successful and failed rows, provider-request count, token sums, and latency when a sample exists. Estimated cost and rate-limit events render “Not available” when the API value is null. Counts come from `ai_usage_logs`, `ai_sessions`, and `ai_messages`.

## 3. Provider settings

Provider, model, key, live authorization, output limit, timeout, session budget, rate limit, and catalog limit are environment-controlled and read-only in Admin. Five feature flags are database-controlled. `assistant_enabled`, semantic search, recommendations, and catalog drafts are now enforced. The review-summary flag has no endpoint. No control pretends to enable live calls.

## 4. Session management

API ownership rejection is tested: another customer receives `ai_session_forbidden`. Staff responses mask the bearer token and omit shopping context and email. Guest create, one continued guest message, and restored local history were seen in the browser. Customer login, logout, and a second browser profile were **not tested**. Idle expiry stays 180 minutes and was not waited out in a browser.

## 5. Catalog accuracy

Live MySQL published catalog total is 0. The new guest query “Show shirts under ৳2,000” correctly returned no published products. A stale local card for F1.1 QA Linen Shirt could not be added, and its PDP says the product is not published. Sqlite test coverage revalidates a price change between turns. Sale, size, category, brand, and comparison were not re-run against live products because none are published. The database was not reseeded.

## 6. Multi-turn conversation

Browser: one new English turn plus restored history. Filter preservation across “under ৳3,000”, “only black”, and “size M” was not clicked. Existing mocked conversation tests still cover that path. Unrelated sessions do not share filters in those tests.

## 7. Bangla and English

The new browser turn was English. Bangla text visible in the panel is restored history, not a new submission. Storefront unit tests cover a Bangla locale hint with mocked content. That is not a claim of unrestricted language understanding. Empty, long, and unsupported messages were not retyped in the browser.

## 8. Security

Automated coverage still rejects SQL-shaped tools, invented prices and products, cross-session access, missing auth on staff routes, and secret fields in config JSON. No failed security test remained. Browser prompt injection was not retyped. No API key was displayed or logged by the admin payload.

## 9. Usage and cost

Token columns are real. Cost stays null unless both price-per-million configs are numeric. A fixture cost of 25 stays null without prices and becomes 25 when both prices are set. Rate-limit events are not stored and display “Not available”. The 20-per-minute limiter, token budget, and tool-round cap remain.

## 10. Provider failure handling

401, 429, timeout, empty body, bad tool arguments, tool-loop cap, and grounding rejections still map to sandbox fallback reasons. `live_model_called` was false in the browser. Live provider verification is blocked because the four authorization requirements are unset on purpose.

## 11. Concierge UI

Launcher, header, browsing context, welcome, history, variant select, disabled camera and microphone, and the no-live-model status were observed. The panel was not redesigned. The homepage marketing section still contains fixture sentences; that section was left unchanged. Add to Bag on a stale card failed closed.

## 12. Mobile and desktop

Measured in the IDE browser with the panel open: 320, 375, 390, 430, 768, 1024, and 1440. No horizontal overflow. Desktop panel width was 440px. Cart and checkout were not opened at those widths, so overlap was not visually proven. Escape was delivered; a closed-panel screenshot was not taken before the product navigation.

## 13. Hydration

The IDE browser injects `data-cursor-ref`. The dev overlay did not contain a hydration mismatch string. The category grid rendered its empty state, so the image path was not on screen. A normal browser without IDE attributes was **not tested**. The warning was not suppressed. Result: **not tested** outside the instrumented browser.

## 14. Port 8000

`/storage/` asset URLs now use the configured API origin. Hardcoded Next image patterns for port 8000 were removed. Other absolute URLs are unchanged. The dev log for `/` and `/products/f1-1-qa-linen-shirt` showed no connection refusal to port 8000. `APP_URL` is still port 8000 and was intentionally left alone. A live product image was not fetched because the published catalog has no media on those pages.

## 15. Laravel tests

`php vendor/bin/phpunit`: **246 tests, 2479 assertions, OK**. Includes `AiAdminReadinessTest` (admin status, null versus configured cost, masked sessions, feature-flag 403, price revalidation, cross-customer rejection). phpunit still uses sqlite memory and did not touch MySQL.

## 16. Storefront

TypeScript: pass. ESLint: 0 errors, 3 existing warnings (`layout.tsx` font, `LiveAccount` img, unused `appearance`). Vitest: **35 files, 132 tests, passed**. `next build`: pass, 45 static pages, same 3 warnings. Dev server was stopped for the build and started again. It is Ready on http://127.0.0.1:3000.

## 17. Admin

`tsc --noEmit`: pass. ESLint: 0 errors, 2 existing react-refresh warnings. Vitest: **33 files, 129 tests, passed**, including the dashboard secret assertion. `npm run build` (`tsc -b` and Vite): pass.

## 18. Live provider

**BLOCKED.** Credentials and `AI_LIVE_CALLS_AUTHORIZED` were not enabled. The browser status line stated that a live model was not called.

## 19. Remaining AI blockers

- No authorized live provider, so production model quality is unmeasured.
- Published MySQL catalog is empty, so live recommendation accuracy cannot be shown on real shirts.
- Staff can still read transcript text when they have `ai.view`.
- Rate-limit events are not persisted.
- Review-summary flag is stored and unused.
- Customer logout was not repeated in a browser.
- Hydration was not confirmed outside the IDE browser.
- `APP_URL` remains on port 8000 until a deploy env change, which this checkpoint does not make.

## 20. AI-1D acceptance

**Accept AI-1D as a local QA and hardening checkpoint.** Admin metrics, feature-flag enforcement, staff payload redaction, storage-origin rewrite, and the automated suites are code-complete and green. Live concierge behavior was verified only for a guest no-match, a rejected stale add, an unpublished PDP, and the seven widths in the IDE browser.

## 21. Public launch

**Not ready.** AI-1D does not approve launch. COM-1.1 blockers remain, including `APP_DEBUG=true`, `APP_URL` on port 8000, historical COD paid without collection (`ORD-20261120-KMWR1EMU`), shared staff/customer session cookie, and simulated remittance rows. Online payments and a live courier are still unconfigured.

## Code-complete versus live-verified

| Item | Code-complete | Live-verified |
| --- | --- | --- |
| Dashboard metrics and “Not available” | Yes | Admin UI not opened in the browser this pass. API tests passed |
| Feature flags | Yes | Not toggled in the admin browser |
| Staff token masking | Yes | API test only |
| Price revalidation | Yes, sqlite | Live catalog empty, so not on a published shirt |
| Guest no-match | Yes | Yes, against empty MySQL catalog |
| Stale add blocked in the UI | Client error shown | Yes. Bag stayed 0. Response body not captured |
| Port 8000 image fetch | Rewrite in place | No 8000 error on the two routes that were loaded. No product image was requested |
| Hydration | No code suppression | Not tested in a normal browser |
| Live model | Intentionally off | Not called |
