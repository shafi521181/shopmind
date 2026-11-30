# COM-1 order operations

Admin order directory: `/commerce/orders`. Detail: `/commerce/orders/:orderNumber`.

## Queues

Queue buttons are filters over existing columns. The row badge still shows the enum. The query parameter sent by the admin table is `orders_queue` in the page URL and `queue` on `GET /api/v1/staff/orders`.

| Label | Filter |
| --- | --- |
| All | no queue |
| Placed | `status=placed` and `confirmed_at` is null |
| Confirmed | `confirmed_at` set and status is `placed` or `paid` |
| Ready for picking | `status=fulfilling`, shipping `pending`, an allocation in `allocated`, and no completed or exception pick task |
| Packing | shipping `pending` and a pick task in `completed` |
| Ready for dispatch | shipping `ready` |
| Shipped | `status=shipped` |
| Delivered | `status=delivered` |
| Cancelled | `status=cancelled` |
| Returned | `status=returned` |

An unknown queue value is ignored. The status dropdown still lists the real enums, including `returned`.

## Row

Each row shows order number, customer, placed date, total, payment method, payment status, fulfillment status, warehouse name, and shipping method. Warehouse and shipping method hide below the `xl` breakpoint. Pagination, search, and the existing status/payment/fulfillment filters stay server-side. The list resource still omits line items. Warehouse is one eager load (`id`, `name`, `code`).

## Confirmation

`POST /api/v1/staff/orders/{orderNumber}/confirm` locks the order.

Rejected: cancelled, delivered, returned, missing address name/phone/line1/division, missing shipping method, or an active reservation that does not cover an open line.

If `confirmed_at` is already set, the call returns the order. Otherwise it sets `confirmed_at` and `confirmed_by` and writes a timeline row `confirmed_at` / "Order confirmed". It does not change `OrderStatus`.

A cancelled order cannot be confirmed. A customer session receives 403. An anonymous call receives 401.

## Detail actions

Confirm, allocate, create pick task, start picking, complete picking, pack, dispatch, and confirm delivery are separate buttons. Each stays disabled until the previous real state exists. Status changes go through the staff API.
