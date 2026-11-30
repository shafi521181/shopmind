import type { OrderRecord } from "@/types/checkout";
import type {
  CourierLink,
  OrderTrackingView,
  ShipmentStatus,
  TrackingTimelineEvent,
} from "@/types/tracking";

/**
 * Build tracking view from verified order fields only.
 * Never invents live GPS/courier telemetry.
 */
export function buildOrderTrackingView(order: OrderRecord): OrderTrackingView {
  const shipmentStatus = deriveShipmentStatus(order);
  const timeline = buildTimeline(order, shipmentStatus);
  const courier = deriveCourier(order, shipmentStatus);
  const notes: string[] = [
    "Tracking states are derived from order records — not live map telemetry.",
    `Fixture source: ${order.source}`,
  ];

  if (order.paymentStatus === "cod_pending") {
    notes.push("COD pending collection is not the same as paid.");
  }
  if (order.paymentStatus === "pending" || order.paymentStatus === "unknown") {
    notes.push("Online payment remains pending/unknown until a server confirms.");
  }

  return {
    source: order.source,
    order,
    orderStatusLabel: labelOrder(order),
    paymentStatus: order.paymentStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    shipmentStatus,
    timeline,
    courier,
    notes,
  };
}

function deriveShipmentStatus(order: OrderRecord): ShipmentStatus {
  switch (order.fulfillmentStatus) {
    case "cancelled":
      return "cancelled";
    case "delivered":
      return "delivered";
    case "shipped":
      return "in_transit";
    case "processing":
      return "not_shipped";
    case "confirmed":
      return order.paymentMethodId === "cod" ? "not_shipped" : "not_shipped";
    case "unconfirmed":
      return "not_shipped";
    default:
      return "not_shipped";
  }
}

function deriveCourier(
  order: OrderRecord,
  shipment: ShipmentStatus,
): CourierLink | undefined {
  // Only expose courier links when shipment has begun and fixture provides a stub URL
  if (shipment === "not_shipped" || shipment === "cancelled") return undefined;
  if (order.source !== "fixture") return undefined;
  return {
    label: "Carrier tracking (fixture link)",
    href: `https://example.invalid/track/${encodeURIComponent(order.orderRef)}`,
    trackingNumber: `FX-${order.orderRef.replace(/\W/g, "").slice(-8)}`,
  };
}

function buildTimeline(
  order: OrderRecord,
  shipment: ShipmentStatus,
): TrackingTimelineEvent[] {
  const created = order.createdAt;
  const events: TrackingTimelineEvent[] = [
    {
      id: "placed",
      at: created,
      title: "Order placed",
      description: `Reference ${order.orderRef}`,
      state: "complete",
    },
    {
      id: "payment",
      at: created,
      title: "Payment",
      description: paymentCopy(order.paymentStatus),
      state:
        order.paymentStatus === "failed"
          ? "attention"
          : order.paymentStatus === "paid"
            ? "complete"
            : "current",
    },
    {
      id: "fulfillment",
      at: created,
      title: "Fulfillment",
      description: `Status: ${order.fulfillmentStatus}`,
      state:
        order.fulfillmentStatus === "cancelled"
          ? "attention"
          : order.fulfillmentStatus === "confirmed" ||
              order.fulfillmentStatus === "processing" ||
              order.fulfillmentStatus === "shipped" ||
              order.fulfillmentStatus === "delivered"
            ? "complete"
            : "upcoming",
    },
    {
      id: "shipment",
      at: created,
      title: "Shipment",
      description: shipmentCopy(shipment),
      state:
        shipment === "failed" || shipment === "delayed" || shipment === "returned"
          ? "attention"
          : shipment === "delivered"
            ? "complete"
            : shipment === "in_transit" || shipment === "out_for_delivery"
              ? "current"
              : shipment === "cancelled"
                ? "attention"
                : "upcoming",
    },
  ];

  if (shipment === "delayed") {
    events.push({
      id: "delay",
      at: created,
      title: "Delivery delayed",
      description: "Carrier reported a delay when available from the order API.",
      state: "attention",
    });
  }
  if (shipment === "failed") {
    events.push({
      id: "failed",
      at: created,
      title: "Delivery failed",
      description: "Failed delivery attempts appear here when reported by fulfillment.",
      state: "attention",
    });
  }
  if (shipment === "returned") {
    events.push({
      id: "returned",
      at: created,
      title: "Returned",
      description: "Return to merchant recorded on the order.",
      state: "attention",
    });
  }

  return events;
}

function paymentCopy(status: OrderRecord["paymentStatus"]) {
  switch (status) {
    case "paid":
      return "Paid (verified)";
    case "cod_pending":
      return "COD pending collection";
    case "pending":
    case "unknown":
      return "Pending / unknown — not declared paid in the browser";
    case "failed":
      return "Payment failed";
    default:
      return status;
  }
}

function shipmentCopy(status: ShipmentStatus) {
  switch (status) {
    case "not_shipped":
      return "Not shipped yet";
    case "in_transit":
      return "In transit";
    case "out_for_delivery":
      return "Out for delivery";
    case "delivered":
      return "Delivered";
    case "delayed":
      return "Delayed";
    case "failed":
      return "Failed delivery";
    case "returned":
      return "Returned";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

function labelOrder(order: OrderRecord) {
  if (order.fulfillmentStatus === "cancelled") return "Cancelled";
  if (order.fulfillmentStatus === "delivered") return "Delivered";
  if (order.fulfillmentStatus === "shipped") return "Shipped";
  if (order.fulfillmentStatus === "processing") return "Processing";
  if (order.fulfillmentStatus === "confirmed") return "Confirmed";
  return "Unconfirmed";
}

/** Demo helpers for UI states without inventing GPS */
export function withShipmentOverride(
  view: OrderTrackingView,
  shipmentStatus: ShipmentStatus,
): OrderTrackingView {
  const next = {
    ...view,
    shipmentStatus,
    timeline: buildTimeline(view.order, shipmentStatus),
    courier: deriveCourier(view.order, shipmentStatus),
  };
  return next;
}
