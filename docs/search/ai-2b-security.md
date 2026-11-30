# AI-2B security

| Check | Result |
| --- | --- |
| `%' OR 1=1 --` | No rows. `LIKE` parameters are bound. |
| Query over 500 characters | 422 from the existing validator |
| Token spam | Planner keeps at most 6 tokens. The normalizer keeps at most 12. |
| Draft and archived rows | 0 leaks in the 80-product run |
| Stale document | Still rejected by `listPublished`, covered by the AI-2A test |
| Cost in the public payload | Not added |
| Diagnostics | `semantic_available` and `ranking_version` are public and contain no secrets |
| Rate limit | `GET /api/v1/ai/search` still uses `throttle:ai` |
| Embeddings and API keys | Not called |

A live flood of the rate limiter was not run.
