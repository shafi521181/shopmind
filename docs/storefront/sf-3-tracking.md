# SF-3 live tracking

`/orders/track` uses the live form when checkout fixtures are off. The design tracking page remains only when `NEXT_PUBLIC_USE_CHECKOUT_FIXTURES=true`.

Account tracking is the owned order detail, not a public lookup.

The page prints the current `status`, `fulfillment_status`, and `shipping_status` from the API. It lists `statusHistories` and shipment `tracking_events` when those rows exist.

It does not mark Packed, Shipped, or Delivered complete unless that value is the current status or a recorded event. An order with no history rows shows the current status and the sentence “No additional tracking events have been recorded.”

A carrier link is rendered only when `tracking_url` is an `http` or `https` URL. `javascript:` URLs are dropped. `safeTrackingUrl` and `recordedTrackingEvents` cover that in `tracking-status.test.ts`.
