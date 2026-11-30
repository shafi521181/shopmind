# COM-2 gap matrix

Classifications use the CAT-2.2 sqlite run and the COM-1 code and reports. A passing feature test is not a new browser certification. No commerce code was changed.

| Module | Existing implementation | Evidence | Missing | Security risk | Data migration | API changes | Frontend changes | Tests | Priority | COM-2 phase |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Guest cart totals | IMPLEMENTED_AND_VERIFIED | `test_guest_cart_add_recalculates_server_totals` | Browser refresh not opened here | Client price is ignored by the test | None | None | None in this checkpoint | Keep the feature test | P2 | COM-2A |
| Cart merge | IMPLEMENTED_AND_VERIFIED | `test_cart_merge_on_authentication` | None found in this audit | Staff must not inherit a guest cart; the staff-session test passed | None | None | None | Existing | P2 | COM-2A |
| Checkout idempotency | IMPLEMENTED_AND_VERIFIED | `test_coupon_validation_and_checkout_idempotent_submit` | Browser double-submit not opened | Duplicate order if the key is ignored | None | None | None | Existing | P1 | COM-2B |
| In-process oversell guard | IMPLEMENTED_AND_VERIFIED | `test_simultaneous_checkout_does_not_oversell` | Two OS processes against MySQL | Oversell if the lock is weaker than the test | None | None | None | Add a two-process MySQL test later | P1 | COM-2D |
| Unavailable stock | IMPLEMENTED_AND_VERIFIED | `test_checkout_rejects_unavailable_inventory` | None found | None new | None | None | None | Existing | P1 | COM-2D |
| Reservation release on cancel | IMPLEMENTED_AND_VERIFIED | Cart and COM-1 cancel tests | None found | Stock can stay reserved if release is skipped | None | None | None | Existing | P1 | COM-2C |
| Order ownership | IMPLEMENTED_AND_VERIFIED | Customer and portal isolation tests | Browser account pages not opened | Cross-customer reads | None | None | None | Existing | P1 | COM-2A |
| Guest tracking | IMPLEMENTED_AND_VERIFIED | Token, hidden address, bad credentials, rate limit | Storefront badge noted in COM-1 was not rechecked | Phone enumeration | None | None | None | Existing | P2 | COM-2G |
| Fulfillment confirm through delivery | IMPLEMENTED_AND_VERIFIED | `Com1FulfillmentOperationsTest`, `FulfillmentFlowTest` | Fresh browser pass not repeated | Status writes from the client | None | None | None | Existing | P1 | COM-2A |
| Partial line fulfillment | PARTIAL | Explicitly rejected | A stock policy before any partial ship | Inconsistent on-hand if enabled early | Would need one | Would need one | Admin would need one | Existing rejection tests | P3 | Not COM-2 |
| COD collection and reversal | IMPLEMENTED_AND_VERIFIED | COM-1 and payment tests | Live remittance settlement | Marking COD paid without collection | None | None | None | Existing | P1 | COM-2A |
| Online gateway | PARTIAL | Sandbox initiate, webhook, invalid signature, missing SSLCommerz credentials | Live credentials and a real capture | Unsigned callbacks | None until a gateway is chosen | None until then | None until then | Existing sandbox tests | P1 | Later payment module |
| Refunds and returns | IMPLEMENTED_AND_VERIFIED | Return eligibility and COD refund tests | Restock is not automatic | Refund without a returnable quantity | None | None | None | Existing | P2 | COM-2E |
| Shipping quote | IMPLEMENTED_AND_VERIFIED | Serviceability test and fictional sandbox tracking | Live courier and tracking URL | Invented tracking | None | None | None | Existing | P2 | Later shipping module |
| Manual dispatch | IMPLEMENTED_AND_VERIFIED | COM-1 dispatch tests | Courier booking | Second stock movement | None | None | None | Existing | P2 | Later shipping module |
| Coupons | PARTIAL | Checkout test validates a coupon | A full coupon program was not re-audited | Client-supplied discount | None | None | None | One checkout test | P3 | Do not duplicate the coupon module |
| Multi-warehouse | PARTIAL | Checkout uses the cart warehouse | Bin on the reservation, package dimensions | None new | None | None | None | COM-1 notes the gap | P3 | Later warehouse module |
| B2B and POS | NOT_APPLICABLE | Separate modules and tests exist | Not part of COM-2 | Do not fold them into COM-2 | None | None | None | Their own suites | n/a | Out of COM-2 |
| Browser commerce pass | NOT TESTED | COM-1 had an earlier browser order | A new CAT-2.2 browser checkout | None by itself | None | None | None | Needs a later pass | P1 | COM-2G |
