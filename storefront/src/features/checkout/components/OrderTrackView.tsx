"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { trackGuestOrder } from "@/services/checkout";
import { buildOrderTrackingView, withShipmentOverride } from "@/services/tracking";
import type { OrderRecord } from "@/types/checkout";
import type { ShipmentStatus } from "@/types/tracking";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { OrderTrackingPanel } from "@/features/tracking/components/OrderTrackingPanel";

export function OrderTrackView({ initialRef }: { initialRef?: string }) {
  const [orderRef, setOrderRef] = useState(initialRef ?? "");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [demoShipment, setDemoShipment] = useState<ShipmentStatus | "">("");

  const view = useMemo(() => {
    if (!order) return null;
    const base = buildOrderTrackingView(order);
    return demoShipment ? withShipmentOverride(base, demoShipment) : base;
  }, [order, demoShipment]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOrder(null);
    setDemoShipment("");
    const result = await trackGuestOrder({ orderRef, email });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setOrder(result.order);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-2">
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">Track order</h1>
        <p className="text-[length:var(--text-body-md)] text-gray">
          Guest verification requires order reference + checkout email. Payment, fulfillment, and
          shipment states are shown independently — never fabricated live GPS.
        </p>
      </header>

      <form
        onSubmit={onSubmit}
        className="space-y-3 rounded-2xl border border-border bg-white p-5"
      >
        <Input
          label="Order reference"
          name="order_ref"
          autoComplete="off"
          value={orderRef}
          onChange={(e) => setOrderRef(e.target.value)}
          required
          placeholder="SM-FIX-######"
        />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        {error ? (
          <p className="text-[length:var(--text-label-md)] text-error" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" fullWidth loading={loading} disabled={loading}>
          Verify & track
        </Button>
      </form>

      {view ? (
        <div className="space-y-4">
          <label className="block text-[length:var(--text-label-md)] font-semibold">
            Preview uncommon shipment states (fixture UI only)
            <select
              className="mt-1 min-h-11 w-full rounded-full border border-border bg-white px-4"
              value={demoShipment}
              onChange={(e) =>
                setDemoShipment(e.target.value as ShipmentStatus | "")
              }
            >
              <option value="">Use derived shipment status</option>
              <option value="delayed">Delayed</option>
              <option value="failed">Failed delivery</option>
              <option value="returned">Returned</option>
              <option value="cancelled">Cancelled</option>
              <option value="in_transit">In transit</option>
              <option value="delivered">Delivered</option>
            </select>
          </label>
          <OrderTrackingPanel view={view} />
          <Link
            href={`/orders/confirmation?ref=${encodeURIComponent(order!.orderRef)}&token=${encodeURIComponent(order!.accessToken)}`}
            className="inline-block font-semibold text-ai-violet"
          >
            Open confirmation
          </Link>
        </div>
      ) : null}
    </div>
  );
}
