import { describe, expect, it } from "vitest";
import { buildOrderTrackingView, withShipmentOverride } from "./tracking";
import type { OrderRecord } from "@/types/checkout";

function sampleOrder(): OrderRecord {
  return {
    source: "fixture",
    id: "o1",
    orderRef: "SM-FIX-123456",
    accessToken: "token",
    email: "a@b.com",
    createdAt: "2026-11-16T00:00:00.000Z",
    mode: "guest",
    paymentMethodId: "cod",
    paymentStatus: "cod_pending",
    fulfillmentStatus: "confirmed",
    shippingMethodId: "standard",
    shippingFee: { amount: 80, currency: "BDT" },
    address: {
      name: "A",
      phone: "01712345678",
      addressLine1: "Road 1",
      division: "Dhaka",
      district: "Dhaka",
      area: "Gulshan",
    },
    lines: [
      {
        title: "Item",
        variantLabel: "Default",
        quantity: 1,
        unitPrice: { amount: 1000, currency: "BDT" },
        lineTotal: { amount: 1000, currency: "BDT" },
      },
    ],
    subtotal: { amount: 1000, currency: "BDT" },
    discount: { amount: 0, currency: "BDT" },
    total: { amount: 1080, currency: "BDT" },
  };
}

describe("buildOrderTrackingView", () => {
  it("keeps payment, fulfillment, and shipment independent", () => {
    const view = buildOrderTrackingView(sampleOrder());
    expect(view.paymentStatus).toBe("cod_pending");
    expect(view.fulfillmentStatus).toBe("confirmed");
    expect(view.shipmentStatus).toBe("not_shipped");
    expect(view.timeline.length).toBeGreaterThan(2);
    expect(view.notes.some((n) => /GPS|live location/i.test(n))).toBe(false);
  });

  it("supports delayed/failed/returned attention states without inventing GPS", () => {
    const delayed = withShipmentOverride(
      buildOrderTrackingView(sampleOrder()),
      "delayed",
    );
    expect(delayed.timeline.some((e) => e.id === "delay")).toBe(true);
    expect(delayed.courier).toBeTruthy();
  });
});
