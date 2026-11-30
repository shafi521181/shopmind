# COM-1 picking and packing

## Picking

`POST /api/v1/staff/orders/{orderNumber}/pick-tasks` requires allocations in `allocated`. A second open or in-progress task returns `duplicate_pick_task`. Lines copy `warehouse_bin_id` from the reservation balance when one exists. The admin line shows "bin not assigned" when it does not.

`POST /api/v1/staff/orders/pick-tasks/{pickTask}/start` sets `in_progress`, `started_at`, and `assigned_to`. A task already in progress is returned as-is.

`POST /api/v1/staff/orders/pick-tasks/{pickTask}/complete` requires every line and `quantity_picked` exactly equal to `quantity_requested`. A lower quantity returns `partial_fulfillment_unsupported`. A higher or missing quantity returns `invalid_quantity`. Validation runs before any status write. Staff identity and completion time are stored on the task.

The checklist shows order number, warehouse, product name, variant, SKU, quantity to pick, quantity picked, and bin when present.

## Packing

`POST /api/v1/staff/orders/{orderNumber}/pack` requires a completed pick task. Packed quantity must equal picked quantity and `quantityOpenToFulfill()`. Otherwise the response is `pack_exceeds_picked` or `partial_fulfillment_unsupported`.

The call creates a shipment in `packed`, a package code, and optional `weight_grams`. It does not create a tracking number, a tracking URL, or a carrier label. It writes a tracking event `packed` and sets order shipping status to `ready`.

Dimensions are not stored. The browser test used carrier code `manual` and weight 250 grams. Package code was `PKG-ORD-20261120-PCUINBCS`.
