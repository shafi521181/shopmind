# AI-1D production readiness

AI-1D does not approve a public launch. COM-1.1 finance, COD reconciliation, debug, infrastructure, and payment gates stay in `docs/qa/com-1-1-production-blockers.md`.

| Area | Result | Evidence |
| --- | --- | --- |
| Live provider credentials | BLOCKED | `backend/.env` has no OpenAI key and was not edited |
| Explicit live-call authorization | BLOCKED | Flag remains false. No admin control can set it |
| AI usage limits | PASS | 20/minute limiter, session token budget, tool-round cap, feature flags enforced. Rate-limit event history is not stored |
| Prompt injection controls | PASS | Automated guard and tool allow-list. Not retyped in the browser |
| Session isolation | PASS for API | `ai_session_forbidden` in PHPUnit. Browser login/logout not tested |
| Catalog accuracy | PASS for empty catalog and sqlite price change | Live MySQL published catalog is empty. Stale local cards do not add to the bag |
| Error handling | PASS | Fallback reasons stay sandbox. Browser showed the no-live-model status |
| Logging and privacy | PASS | Config responses omit the API key. Staff session payloads drop the bearer token, context, and email |
| Admin RBAC | PASS | Staff AI routes require Sanctum plus `ai.view` / `ai.manage`. Guest is 401 |
| Storefront hydration | NOT TESTED in a normal browser | IDE browser is instrumented. Empty category grid did not render the image path. Warning was not suppressed |
| API origin configuration | PASS for the app change | `/storage/` URLs rewrite to `NEXT_PUBLIC_API_ORIGIN`. Hardcoded port-8000 image patterns were removed. No port-8000 fetch appeared on the tested homepage and PDP. `APP_URL` is still port 8000 and was not changed |
| Commerce launch blockers | BLOCKED | Unchanged COM-1.1 list, including `APP_DEBUG=true`, historical COD paid without collection, shared staff/customer cookie, and simulated remittances |

Code that is complete: admin metrics, feature-flag enforcement, masked staff session payloads, storage-origin rewrite, and the focused PHPUnit coverage.

Live-verified: guest no-match against the empty published catalog, failed add of a stale variant, unpublished PDP, seven widths without horizontal overflow, and the absence of a port-8000 error in that dev log.

Not live-verified: a paid or authorized model call, a published-catalog recommendation, customer logout in the browser, hydration outside the IDE, and cart/checkout overlap.
