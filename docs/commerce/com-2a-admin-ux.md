# COM-2A admin UX

Admin `http://127.0.0.1:5182` proxied to the isolated API with `VITE_DEV_API_PROXY`. The proxy stays off unless that variable is set. Headless Edge.

| Check | Result |
| --- | --- |
| Manager login | 200 |
| `/commerce/orders` | Showed `ORD-20261121-FMITKEQP` |
| Order detail | Opened. The page contained an order status or COD control |
| Desktop overflow | 0 at 1440 |
| Mobile overflow | 0 at 390 |

The order was already placed by the storefront, so this pass did not click Confirm, Dispatch, or Collect again. Those actions were executed through the staff API on a different isolated order and are recorded in the fulfillment and COD notes. The admin screen was not redesigned.
