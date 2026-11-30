# AI-1E session security

## Shared environment

Users table count is 0. No customer or staff account was created. Browser login, logout, account switching, and a second customer profile are BLOCKED in the shared environment.

The timing probe created one guest AI session. The token was not written to the report. `is_sandbox` was true. A second browser profile was not given that token.

Normal Chrome opened the concierge and closed it with Escape. It did not submit a message, so refresh restoration of a new guest transcript was NOT TESTED in that profile.

## Isolated sqlite

Existing `AiCatalogGroundingTest::test_session_ownership_staff_isolation_expiry_and_abuse_limits` still asserts:

- A customer session stores that user id.
- Another customer receives `ai_session_forbidden`.
- A staff user cannot read the customer session and a session started while acting as staff has a null user id.
- A customer cannot continue a guest token.
- A session idle for two days returns `ai_session_expired`.
- A message longer than 4000 characters is 422.
- Prompt injection is flagged and does not drop products.
- With the limit set to 2, the third session create is HTTP 429.

AI-1E did not weaken that test and did not raise the live limiter to force a shared-environment 429. The storefront countdown and draft preservation remain covered by `concierge.test.tsx` (`keeps the draft and shows a cooldown on 429`). That countdown was not clicked in Chrome during this checkpoint.

Guest and customer cart tokens stay separate from AI session tokens. Staff and customer still share one Sanctum cookie name on a host. That architecture was not changed.
