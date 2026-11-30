# CAT-1 inventory integration

Inventory remains warehouse balances: on-hand, reserved, damaged, quarantine, blocked. Available quantity is on-hand minus those holds. `AdjustmentService` rejects an adjustment that would make on-hand negative (`negative_stock`).

Public availability for the saree is `in_stock` with on-hand 50 and reserved 0. The isolated fixture with on-hand 0 was `out_of_stock` while still published.

Cart policy is unchanged. An active variant with zero on-hand can be added. Stock is reserved at checkout, not on add. CAT-1 did not change that. The shared cart test added one unit of the in-stock Green variant and then removed it. On-hand was not rewritten.

No inventory balance was created in shared MySQL by this checkpoint. The balances on the saree were created through the existing admin workflow.
