# COM-1.1 authentication and authorization

SF-2.1 boundaries were not redesigned. One host-only Sanctum cookie remains. `localhost` and `127.0.0.1` are different cookie hosts. This checkpoint used the existing admin session in the IDE browser and did not log the customer into that same browser, because login replaces the session.

| Check | Status | Evidence |
| --- | --- | --- |
| Staff cannot own a customer cart | PASS | Full PHPUnit includes the SF-2.1 cart/checkout isolation tests. Not re-clicked live |
| Staff cannot own a customer order | PASS | Same suite. Browser order `user_id` is 1 (customer), created from an existing customer cart token while the storefront header showed Sign in |
| Customer cannot access staff routes | PASS | Staff routes use `auth:sanctum`, `account.active`, and `staff:<permission>` |
| Guest cart token isolation | PASS | Suite. Live leftover token attached the new order to customer 1. Documented limitation, not a redesign |
| Customer order ownership | PASS | Suite |
| Cross-customer rejection | PASS | Suite |
| Guest tracking verification | PASS in suite | Not re-run live. This browser order is customer-owned, so phone tracking should not reveal it. Live guest track of this order: NOT TESTED |
| Guest tracking rate limit | PASS in suite | `CustomerAccountAccessTest` covers 429. The shared IP was not burned this session. Live rate limit: NOT TESTED |
| Return ownership | PASS | Return `RET-C1QI6ZGMTG` is on order 43. Refund was not approved and no refund row exists |
| Fulfillment RBAC | PASS | Admin actions succeeded for Demo Admin. Anonymous staff calls are 401 in the suite |
| COD collection RBAC | PASS | Collection recorded by the staff session |
| Reversal requires `finance.manage` | PASS | Suite assertion. Live reversal was not clicked |

The shared-browser limitation stands: the storefront can show Sign in while the API cart token still belongs to customer 1. A second browser profile is required to be staff and customer at the same time. CSRF and Sanctum were not weakened.
