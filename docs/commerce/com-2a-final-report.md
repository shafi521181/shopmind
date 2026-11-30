# COM-2A final report

Existing cart, checkout, orders, reservations, COD, returns, and manual fulfillment were verified on isolated MySQL. No commerce service, table, or API was added. No code defect required a change. Nothing was committed or deployed. `backend/.env` and port 8001 were not changed.

## Acceptance matrix

| # | Item | Result |
| --- | --- | --- |
| 1 | Architecture audit | PASS. Baseline written before any test run. |
| 2 | Shared database protection | PASS. Shared name `shopmind ai`. Target `shopmind_com2a`. `same_database=no`. Pistachio search total 0. |
| 3 | Isolated MySQL | PASS. `target_test_only=yes`, `safe_for_destructive_tests=yes` before `migrate:fresh`. |
| 4 | Guest cart | PASS. Add, update, remove, server price. |
| 5 | Authenticated cart | PASS. Customer login 200 and checkout from that cart. |
| 6 | Cart merge | NOT TESTED on MySQL in this checkpoint. |
| 7 | Server pricing | PASS. Client price and client total were ignored. |
| 8 | Browser checkout | PASS. `ORD-20261121-FMITKEQP` on the confirmation page. |
| 9 | Checkout idempotency | PASS. Repeat submit and two processes returned one order. |
| 10 | Two-process MySQL race | PASS. PIDs 2008 and 7012. One 201, one 422. |
| 11 | Oversell prevention | PASS. Race variant on_hand 1, reserved 1, one order. |
| 12 | Inventory reservation | PASS. Reserve on checkout, on_hand unchanged until dispatch. |
| 13 | Reservation release | PASS. Cancel dropped reserved by 1 and a repeat did not. |
| 14 | Order creation | PASS. Browser and API orders on `shopmind_com2a`. |
| 15 | Status transitions | PASS for confirm, dispatch, deliver, and rejected partial pick. |
| 16 | Cancellation | PASS. Placed order cancelled. Delivered order rejected. |
| 17 | Returns | PARTIAL. Request after delivery succeeded and did not restock. Approval and refund were not walked. |
| 18 | COD accounting | PASS. Due 156000. Over-collection, duplicate, support reversal, and manager reversal behaved as the current rules require. |
| 19 | Manual fulfillment | PASS. Full quantity only. Second dispatch did not move stock again. |
| 20 | Customer authorization | PARTIAL. API ownership passed. Browser account history did not finish loading. |
| 21 | Admin authorization | PASS for login, list, and detail. Fulfillment buttons were not clicked in the browser. |
| 22 | Security cases | PARTIAL. Price, quantity, draft, inactive, CSRF, and cross-customer cases passed. Session expiry was not opened. |
| 23 | Storefront responsive UX | PARTIAL. Main journey and seven widths passed. Keyboard focus and a visible error were not walked. |
| 24 | Admin commerce UX | PARTIAL. List and detail at desktop and 390. Action buttons were not clicked. |
| 25 | Failure recovery | PARTIAL. Duplicate submit, duplicate dispatch, and the stock race recovered. Lock timeout was not induced. |
| 26 | Performance sanity | PASS. Single-sample HTTP timings and in-process query counts. |
| 27 | Laravel regression | PASS. 286 passed, 1 skipped, 3200 assertions, exit 0. |
| 28 | Storefront regression | PASS. 142 tests, build exit 0. |
| 29 | Admin regression | PASS. 131 tests, build exit 0. |
| 30 | Remaining limitations | No live gateway, no live courier, no cart-merge rerun, account page not finished, no lock-timeout injection. |
| 31 | COM-2A recommendation | ACCEPT WITH PARTIALS. |
| 32 | Next checkpoint | Do not rebuild commerce. A later pass only needs the account orders page and a browser double-submit. |
| 33 | Public launch | NOT READY. |

## Isolation

`shared_database=shopmind ai`

`target_database=shopmind_com2a`

`same_database=no`

`target_test_only=yes`

`safe_for_destructive_tests=yes`

`password_printed=no`

`shopmind_com2a` remains as the isolated test database. It must not be used by the shared apps.

## Recommendation

Accept with the partials in rows 6, 17, 20, 22, 23, 24, and 25. The existing commerce path held under a real browser checkout and a two-process MySQL race. No duplicate module was created.

Public launch remains NOT READY.
