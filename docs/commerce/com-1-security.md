# COM-1 security

Fulfillment routes use `auth:sanctum`, `account.active`, and `staff:orders.manage`. The admin UI hides buttons, and the API rejects the same call.

| Action | Unauthorized result |
| --- | --- |
| Anonymous confirm | 401 |
| Customer confirm | 403 |
| Support COD reversal | 403 (`finance.manage` missing) |
| COD marked paid through payment-status | 422 `cod_collection_required` |
| Confirm a cancelled order | rejected |
| Second allocation | `nothing_to_allocate` |
| Pick above or below allocated quantity | `invalid_quantity` or `partial_fulfillment_unsupported` |
| Pack unpicked quantity | `pack_exceeds_picked` |
| Partial dispatch | `partial_fulfillment_unsupported` |
| Dispatch when on-hand cannot cover the reservation | `fulfillment_blocked`, transaction rolled back |
| Second dispatch | existing shipment, no second stock movement |
| Second full COD collection | 422 `duplicate_collection` |
| Collection above outstanding | `invalid_amount` |
| Reversal after a remittance item | `collection_remitted` |
| Guest track with the wrong phone | 404, generic message |

Allocation and collection take row locks inside database transactions. Timeline rows store `changed_by` and the actor name when the user relation is loaded.

`reverseAllocation` releases the checkout reservation. Use it only when the order should give the stock back, not as a harmless undo.

No frontend-only status write was added. Guest tracking still omits street address, phone, email, and customer name.
