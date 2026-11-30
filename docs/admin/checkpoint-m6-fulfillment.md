# Checkpoint M6 — Fulfillment

## Workflow (`FulfillmentService` + `FulfillmentController` + `OrderDetailPage`)

- **Pipeline:** `Allocate` → `Create Pick Task` → `Complete Pick` → `Pack` → `Dispatch` → `Confirm Delivery`.
- **Guards Added:**
  - `allocate()` blocks `cancelled`, `delivered`, and `returned` orders (`422 invalid_order_state`).
  - `createPickTask()` prevents duplicate open/in-progress pick tasks (`422 duplicate_pick_task`).
  - `pack` computes open remaining quantities (`quantity - quantity_shipped - quantity_cancelled`) instead of packing full initial line quantities.
  - **Delivery Confirmation:** Added `FulfillmentService::confirmDelivery()` + `POST /staff/orders/shipments/{shipment}/deliver` (`shipped → delivered` on shipment and `OrderStatus::Delivered` when fulfilled, with tracking event & timeline audit).
  - Carrier adapter `register` & `sync-tracking` buttons wired on shipment cards without inventing external carrier APIs.
