import type { OrderRecord, PaymentStatus, FulfillmentStatus } from "@/types/checkout";

export type ShipmentStatus =
  | "not_shipped"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "delayed"
  | "failed"
  | "returned"
  | "cancelled";

export type TrackingTimelineEvent = {
  id: string;
  at: string;
  title: string;
  description?: string;
  state: "complete" | "current" | "upcoming" | "attention";
};

export type CourierLink = {
  label: string;
  href: string;
  /** Provider-supplied tracking number when present */
  trackingNumber?: string;
};

export type OrderTrackingView = {
  source: "fixture" | "api";
  order: OrderRecord;
  orderStatusLabel: string;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  shipmentStatus: ShipmentStatus;
  timeline: TrackingTimelineEvent[];
  courier?: CourierLink;
  notes: string[];
};
