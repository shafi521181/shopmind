# COM-2B order lifecycle

Script: `backend/storage/app/com2b-lifecycle.php` against API `8023` / DB `shopmind_com2b`. Exit 0.

## Happy path (guest then staff)

| Step | HTTP / outcome |
| --- | --- |
| Cart add tote | 200 |
| Checkout session | 201 |
| Submit | 201 `ORD-20261121-VPWVFBR8` |
| Idempotent replay | 200 same order |
| Confirm → allocate → pick → pack → dispatch | 200/201 |
| COD show | 200 collection id 9 |
| COD delivered | 200 |
| COD over-collect | 422 `invalid_amount` |
| COD collect | 200 |
| Duplicate collect | 422 `duplicate_collection` |

## Owned customer return walk

| Step | HTTP / outcome |
| --- | --- |
| Logged-in checkout | 201 `ORD-20261121-H6FMH9UZ` |
| Fulfill + COD collect | completed |
| Return request | 201 id=2 |
| Authorize | 200 |
| Receive | 200 |
| Inspect pass | 200 |
| Restock decision | 200 |
| Approve refund | 200 |
| Execute refund | 201 `RFN-FWSWZBVUZY` |
| Refund idempotent replay | 201 same ref |
| Cancel after fulfill | 422 `cancellation_ineligible` |

## Unresolved COM-2A items closed

| COM-2A gap | COM-2B |
| --- | --- |
| Returns approve/refund | PASS (authorize → execute-refund) |
| Admin Confirm click | PASS (browser `com2b-admin.mjs`) |
| Lock-timeout induction | Still deferred — not safely forced |

No new order APIs and no financial-schema rewrite.
