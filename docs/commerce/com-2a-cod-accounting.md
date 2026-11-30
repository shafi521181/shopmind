# COM-2A COD accounting

Order `ORD-20261121-LJ0WUAM8`. Delivery did not mark it paid.

| Check | Result |
| --- | --- |
| Amount due | 156000 minor, which is 150000 goods plus 6000 Dhaka standard shipping |
| Set payment status to paid | 422 `cod_collection_required` |
| Collect due plus 1 | 422 `invalid_amount` |
| Collect 156000 with courier reference `COM2A-TEST` | 200 |
| Collect again | 422 `duplicate_collection` |
| Support reversal | 403. Support has `orders.manage` and does not have `finance.manage` |
| Manager reversal | 200 |
| Collect the same due again | 200 |

No live gateway was called. The collection is an isolated test record.
