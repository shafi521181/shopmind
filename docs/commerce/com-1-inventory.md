# COM-1 inventory accounting

| Step | Stock effect |
| --- | --- |
| Checkout | `ReservationService::reserve` increases `reserved`. On-hand is unchanged. |
| Confirm | No stock write. The active reservation must still cover each open line. |
| Allocate | No second reservation and no on-hand decrement. `quantity_allocated` increases. |
| Pick and pack | No stock write. |
| Dispatch | `convertToFulfillment` once: `reserved` and `on_hand` decrease by the reservation quantity, one consume movement. |
| Second dispatch | Returns the shipped shipment. No second movement. |
| Cancel | Active reservations are released. On-hand is not decremented. |
| Return receive/restock | Existing return services. COM-1 does not add a restock write. |

Dispatch is rejected with `fulfillment_blocked` when `on_hand` or `reserved` is below the reservation quantity. The reservation stays active.

Available quantity is on-hand minus reserved. The new guards do not allow available to go negative.

## Browser order evidence

`ORD-20261120-PCUINBCS`, variant 17, reservation quantity 1, status `consumed` after dispatch, `quantity_shipped` 1.

The shared Dhaka balance for variant 17 after the flow was on-hand 7 and reserved 3. Those three reserved units belong to other open reservations. This checkpoint did not measure a warehouse-wide before/after delta. The PHPUnit order starts at on-hand 5 and reserved 1, and ends at on-hand 4 and reserved 0 after one dispatch. A second dispatch does not move stock again.

Historical orders were not edited to produce this result.
