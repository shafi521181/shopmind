# AI-1E production blockers

AI-1E does not approve a public launch. COM-1.1 finance and payment gates stay in force. Optional integrations are not all launch-critical.

| Blocker | Severity | Launch blocker | Evidence | Business impact | Technical impact | Required action | Acceptance |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Live LLM verification | HIGH | No, for a catalog-only concierge. Yes before claiming a live model | Provider sandbox, OpenAI disabled, authorization false | Shoppers get deterministic catalog text | No quality measure of a real model | Operator sets the four flags in the server env and runs a paid call on purpose | `live_model_called` true only after a real success |
| Empty published catalog | CRITICAL | Yes for any shopping launch | products, variants, categories, brands, media, inventory all 0 | Nothing can be bought | AI and catalog APIs correctly return no rows | Merchant publishes real products through the admin flow. Do not reseed test data into this database without approval | Public catalog total greater than 0 and PDP prices match MySQL |
| Normal-browser hydration on a populated catalog | LOW | No | Empty homepage in Chrome 157 had 0 `data-cursor-ref` nodes and no hydration console line | None observed | Image mismatch path was not rendered | Repeat after products and images exist | Clean console with category images present |
| Customer login and logout in a browser | MEDIUM | Yes before customer accounts are offered | users table is 0. Isolated API tests pass | Cannot show session isolation in a browser | No shared-DB account was created | Create approved test customers, then repeat login, logout, and a second customer | Second customer cannot read the first session |
| Product image origin | HIGH | Yes before public images | Disk URL is `APP_URL/storage` on port 8000. Storefront rewrites `/storage/` to port 8001 | Images can fail if a client uses the raw API URL | No live image was requested | Set `APP_URL` to the API origin in the deploy env | A product image loads from the public API host |
| APP_DEBUG true | HIGH | Yes | Config value true | Stack traces on errors | Local only today | Set false for production | Error responses omit traces |
| APP_URL port 8000 | HIGH | Yes | Config and public disk URL | Wrong asset host | Storage URLs bypass Apache on 8001 | Set `APP_URL` without moving the app back to `artisan serve` | New media URLs use the public origin |
| Shared Sanctum cookie | MEDIUM | Yes for staff who also shop | Documented SF-2.1 behavior, unchanged | Staff login replaces the customer session | One host cookie | Separate cookies in a dedicated auth change | Staff and customer sessions coexist |
| Historical COD paid without collection | HIGH | Yes before finance reporting | Order `ORD-20261120-KMWR1EMU` is not in this database now. The COM-1.1 finding still stands if that row exists in a restored backup | Paid status without cash | Reporting | Finance reversal if the row is restored | Payment pending with an audit note |
| Simulated COD remittances | MEDIUM | Yes before finance exports | COM-1.1 test refs. Not recreated here | Test cash looks like bank deposits | Export pollution | Exclude `TEST-COURIER-*` | Reports omit those refs |
| Merchant remittance operations | HIGH | Yes before treating COD as settled | Unchanged from COM-1.1 | Collected cash mistaken for the bank | Duplicate remittance is rejected | Define who reconciles | Collected rows stay unsettled until reconciliation |
| No live courier | MEDIUM | No for manual tracking | Unchanged | Staff type tracking numbers | Shipments stay sandbox | Choose a courier later | A real tracking URL |
| Redis unavailable | MEDIUM | No at current volume | PHP redis extension not loaded | MySQL holds cache, session, and queue | Needs a worker | Install only when operations approve | Cache can move without dropping `disablePutenv` |
| Online gateways unconfigured | HIGH for card or wallet. Not for COD-only | Only if that tender is in the launch | SSLCommerz and bKash unset | Those tenders cannot be taken | Routes exist and are inactive | Configure and capture in sandbox | Callback is the only path to paid |
| Shared catalog empty of orders | HIGH | Yes before reporting historical commerce | orders table is 0 | Prior COM-1.1 rows are not in this database | Do not invent replacements | Restore only from an approved backup | Finance agrees which rows are live |

No AI-1E change marks the platform ready to deploy.
