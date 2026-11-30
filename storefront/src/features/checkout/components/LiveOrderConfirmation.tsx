"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatMoney } from "@/lib/format-money";
import { readPlacedOrder, type PlacedOrder } from "@/services/live/order-session";
import { mapPaymentReturnState } from "@/services/live/payments-api";

function taka(minor = 0) {
  return formatMoney({ amount: minor / 100, currency: "BDT" });
}

const COPY: Record<"pending" | "success" | "failed" | "cancelled", { title: string; body: string }> = {
  pending: {
    title: "Order placed — payment pending",
    body: "Your order is saved. Online payment is only confirmed after the gateway notifies our servers. This page never marks an order paid by itself.",
  },
  success: {
    title: "Payment submitted",
    body: "The gateway reported a successful return. Final paid status still depends on verified server-side confirmation (IPN / execute). Refresh tracking if status stays pending briefly.",
  },
  failed: {
    title: "Payment failed",
    body: "The payment attempt failed or was rejected. Your order may still exist as unpaid — you can retry from support or place a new order.",
  },
  cancelled: {
    title: "Payment cancelled",
    body: "You cancelled the gateway checkout. The order remains unpaid until a verified payment succeeds.",
  },
};

export function LiveOrderConfirmation() {
  const params = useSearchParams();
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [ready, setReady] = useState(false);
  const paymentState = useMemo(
    () => mapPaymentReturnState(params.get("payment")),
    [params],
  );
  const copy = COPY[paymentState];

  useEffect(() => {
    setOrder(readPlacedOrder());
    setReady(true);
  }, []);

  if (!ready) return <main className="p-8">Loading confirmation…</main>;
  if (!order) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="font-serif text-3xl">No order to show</h1>
        <p className="mt-2 text-sm">This browser does not have a confirmation from a checkout you just completed.</p>
        <p className="mt-2 text-sm text-on-surface-variant">Payment return state: {paymentState}</p>
        <Link href="/shop" className="mt-4 inline-flex text-primary">
          Return to the shop
        </Link>
      </main>
    );
  }

  const address = order.shipping_address;
  const isCod = (order.payment_method_code || "cod") === "cod";

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <h1 className="font-serif text-4xl">{isCod ? "Order placed" : copy.title}</h1>
      <p className="text-sm text-on-surface-variant">
        {isCod
          ? "Payment is not collected online. Cash on Delivery stays unpaid until collection."
          : copy.body}
      </p>
      {!isCod ? (
        <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-on-surface-variant">
          Return state: <strong>{paymentState}</strong>
          {params.get("order") ? ` · Order hint ${params.get("order")}` : ""}
        </p>
      ) : null}
      <dl className="grid gap-2 rounded-xl bg-white p-5 text-sm shadow-sm sm:grid-cols-2">
        <div>
          <dt className="text-on-surface-variant">Order number</dt>
          <dd className="font-semibold">{order.order_number}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">Placed</dt>
          <dd>{order.placed_at ? new Date(order.placed_at).toLocaleString() : "—"}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">Order status</dt>
          <dd>{order.status}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">Payment</dt>
          <dd>
            {order.payment_method_code} · {order.payment_status}
          </dd>
        </div>
      </dl>
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Delivery</h2>
        <p className="mt-2 text-sm">
          {address?.name} · {address?.phone}
          <br />
          {address?.line1}
          {address?.area ? `, ${address.area}` : ""}
          <br />
          {address?.district}, {address?.division} {address?.postal_code}
        </p>
      </section>
      <ul className="space-y-3 rounded-xl bg-white p-5 shadow-sm">
        {(order.items ?? []).map((item) => (
          <li key={item.id ?? item.sku} className="flex justify-between gap-3 text-sm">
            <span>
              {item.name} × {item.quantity}
              {item.sku ? <span className="block text-on-surface-variant">{item.sku}</span> : null}
            </span>
            <span>{taka(item.line_total_amount_minor)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 rounded-xl bg-white p-5 text-sm shadow-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{taka(order.totals?.subtotal_amount_minor)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Discount</dt>
          <dd>{taka(order.totals?.discount_amount_minor)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Shipping</dt>
          <dd>{taka(order.totals?.shipping_amount_minor)}</dd>
        </div>
        <div className="flex justify-between font-semibold">
          <dt>Total</dt>
          <dd>{taka(order.totals?.total_amount_minor)}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        <Link href="/orders/track" className="inline-flex rounded-full bg-primary px-6 py-3 text-white">
          Track this order
        </Link>
        <Link href="/shop" className="inline-flex rounded-full border px-6 py-3">
          Continue shopping
        </Link>
      </div>
      <p className="text-sm text-on-surface-variant">
        Guest tracking later uses the phone from this order. The access token stays in this browser and is not shown here.
      </p>
    </main>
  );
}
