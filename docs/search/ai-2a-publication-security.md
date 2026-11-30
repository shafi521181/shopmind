# AI-2A publication and security

## Publication

Draft, archived, future `published_at`, `search_visibility=false`, inactive category, and inactive brand products are not eligible for a document. Unpublishing deletes the document through the observer.

A document left behind by a status change that bypasses the observer is still dropped. `listPublished` requires the published scope before a card is returned. The isolated test inserted that stale row and the search result did not contain the draft.

Product deletion removes the document. Restore recreates it only if the product is eligible again.

## Security checks

| Check | Result |
| --- | --- |
| Draft hidden from `GET /api/v1/ai/search` | PASS in isolated test |
| Archived product has no document | PASS |
| Query `%' OR 1=1 --` | 200 and no rows on the shared API. The normalizer strips quotes. `LIKE` uses a bound parameter. |
| Query longer than 500 characters | 422 from the existing validator |
| Result count | Capped at 8 in the isolated 11-product search |
| Cost in the shared document | Absent |
| Document fields exposed on the card | Not present |
| Staff-only diagnostics | `search:status` is an Artisan command, not a public route |
| Rate limit | The existing `throttle:ai` middleware remains. A live 429 flood was not run. |
| Live model | Shared concierge responses reported `live_model_called=false` |

No user-supplied SQL is executed.
