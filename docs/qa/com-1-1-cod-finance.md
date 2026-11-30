# COM-1.1 COD and remittance

Customer-paid-courier is not merchant settlement. `TEST-COURIER-COM1` and `TEST-COURIER-COM11` are simulated collector references. SSLCommerz and bKash were not activated.

| Case | Status | Evidence |
| --- | --- | --- |
| Pending COD | PASS | Browser order stayed pending until collection |
| Delivery without collection | PASS | After delivery of `ORD-20261120-H5XTSFNV`, UI still showed due BDT 3,990.00, received BDT 0.00 |
| Valid collection | PASS | Collection `COD-7XKE7UBPYH`, 399000 minor, status `collected`, courier `TEST-COURIER-COM11`, collector user 2 at 2026-11-20 14:29:58. Payment timeline `pending → paid`, note “COD collected” |
| Duplicate collection | PASS | Four concurrent MySQL trials: one `ok`, one `duplicate_collection` |
| Partial collection | PASS | Covered by the full PHPUnit suite (`PaymentCodShippingReturnTest`). Not re-clicked in the browser |
| Collection reversal | PASS in suite | Reversal path exists and was not clicked on the browser order |
| Unauthorized reversal | PASS in suite | Support without `finance.manage` is 403 in the COM-1 tests included in the 217 |
| Remittance eligibility | PASS | Browser collection 36 has 0 `cod_remittance_items`. UI copy says settlement stays open until remittance is reconciled |
| Remittance creation | PASS | Four isolated concurrent trials created exactly one item each |
| Duplicate remittance | PASS | Second concurrent call returned `duplicate_remittance` |
| Reversal after remittance | PASS | PHPUnit expects `422 collection_remitted` |

The race remittances are simulated, fee 0, courier `TEST-COURIER-COM11`. They must not be reported as cash received by the merchant. No remittance was created for the browser order.

`ORD-20261120-KMWR1EMU` remains a historical paid-without-collection override. It was not reversed.
