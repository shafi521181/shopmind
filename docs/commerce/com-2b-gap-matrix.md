# COM-2B gap matrix

Extracted from COM-2A before any COM-2B code or database change. Previously accepted PASS items are not reopened unless a change affects them.

| Priority | COM-2A item | Class | Evidence | COM-2B action | COM-2B result |
| --- | --- | --- | --- | --- | --- |
| P0 | Customer authorization / Account Orders page | PARTIAL | Login 200; `/account/orders` aborted / timed out | Diagnose; complete browser journey | **PASS** — login hydration fix + Next cache clear; full account e2e exit 0 |
| P0 | Next checkpoint from COM-2A | Gap | Account orders + browser double-submit | Cover both | **PASS** |
| P1 | Cart merge | NOT TESTED | MySQL merge not rerun in COM-2A | Run on isolated MySQL | **PASS** (`com2b-api.php`) |
| P1 | Storefront responsive UX | PARTIAL | Missing account/cart/checkout widths | Cover gaps | **PASS** overflow 0 at required widths |
| P1 | Security session expiry | PARTIAL | Clock expiry not opened | Logout + protected routes | **PASS** (timed clock expiry still not forced) |
| P2 | Returns approval and refund | PARTIAL | Request only | Walk authorize→execute-refund | **PASS** |
| P2 | Admin commerce UX | PARTIAL | Confirm not clicked | Click Confirm | **PASS** |
| P2 | Failure recovery lock timeout | PARTIAL | Not induced | Defer unless safe | **PARTIAL** — deferred |
| Preserve | Two-process MySQL race | PASS | PIDs 2008/7012 | Preserve | **PASS** preserved |
| Preserve | Browser checkout | PASS | Prior order | Retest incomplete path | **PASS** `ORD-20261121-MAWP5QSD` |
| Preserve | Checkout idempotency | PASS | API races | Browser double-submit | **PASS** |
| Out of scope | Live gateway / courier | Limitation | Explicit | Leave | **NOT READY** |
| Out of scope | Public launch | NOT READY | Blocked | Leave | **NOT READY** |

No FAIL or BLOCKED items remain from the COM-2A acceptance matrix after COM-2B, except the deferred lock-timeout PARTIAL.
