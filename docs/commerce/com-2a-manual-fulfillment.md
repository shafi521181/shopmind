# COM-2A manual fulfillment

Staff manager session against `shopmind_com2a`. Carrier code `manual`. No courier booking.

| Check | Result |
| --- | --- |
| Confirm, allocate, start pick, complete pick, pack | Succeeded for quantity 1 |
| Pick quantity 0 | 422 `partial_fulfillment_unsupported` |
| Dispatch | 200. on_hand decreased by 1. Tracking number stored. `tracking_url` null |
| Dispatch again | 200. on_hand unchanged |
| Deliver | 200. Order `delivered`, payment still `pending` |
| Customer or anonymous confirm | 403 and 401 |

Partial line fulfillment stayed rejected. A second fulfillment path was not added.
