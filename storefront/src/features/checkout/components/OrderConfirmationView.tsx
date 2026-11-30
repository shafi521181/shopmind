"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getOrderSecure } from "@/services/checkout";
import type { OrderRecord } from "@/types/checkout";
import { formatMoney } from "@/lib/format-money";
import { EmptyState } from "@/components/ui/EmptyState";
import { OrderSummary } from "@/components/commerce/OrderSummary";
import type { OrderSummaryLine } from "@/types/commerce";

export function OrderConfirmationView({
  orderRef,
  accessToken,
}: {
  orderRef: string;
  accessToken: string;
}) {
  const [order, setOrder] = useState<OrderRecord | null | undefined>(undefined);

  useEffect(() => {
    if (!orderRef || !accessToken) {
      setOrder(null);
      return;
    }
    setOrder(getOrderSecure({ orderRef, accessToken }));
  }, [orderRef, accessToken]);

  if (order === undefined) {
    return <p className="text-gray">Loading confirmation…</p>;
  }

  if (!order) {
    return (
      <EmptyState
        title="Confirmation unavailable"
        description="This link is missing a valid access token, or the fixture order was not found. We never show another customer’s order."
        action={
          <Link href="/orders/track" className="font-semibold text-ai-violet underline">
            Track with email + reference
          </Link>
        }
      />
    );
  }

  const summary: OrderSummaryLine[] = [
    { id: "sub", label: "Subtotal", amount: order.subtotal },
    ...(order.discount.amount
      ? [
          {
            id: "disc",
            label: "Discount",
            amount: {
              amount: -order.discount.amount,
              currency: order.discount.currency,
            },
            emphasis: "discount" as const,
          },
        ]
      : []),
    { id: "ship", label: "Shipping", amount: order.shippingFee },
    { id: "total", label: "Confirmed total", amount: order.total, emphasis: "total" },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <p className="rounded-xl border border-ai-violet/20 bg-soft-violet/30 px-4 py-3 text-[length:var(--text-label-md)]">
        Fixture order confirmation ({order.source}) — not a live payment or warehouse ticket.
      </p>

      <header className="space-y-2">
        <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
          Thank you
        </p>
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">
          Order {order.orderRef}
        </h1>
        <p className="text-[length:var(--text-body-md)] text-gray">
          Keep this reference. Tracking requires your email plus this reference.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatusCard
          title="Payment status"
          value={labelPayment(order.paymentStatus)}
          hint={
            order.paymentMethodId === "online"
              ? "Online payment was not completed in the browser. Status stays pending/unknown until a server confirms."
              : "COD collection pending is not the same as paid."
          }
        />
        <StatusCard
          title="Fulfillment status"
          value={labelFulfillment(order.fulfillmentStatus)}
          hint="Shown separately from payment on purpose."
        />
      </div>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Items</h2>
        <ul className="mt-3 space-y-2">
          {order.lines.map((line, i) => (
            <li key={`${line.title}-${i}`} className="flex justify-between gap-4 text-[length:var(--text-body-md)]">
              <span>
                {line.title} · {line.variantLabel} × {line.quantity}
              </span>
              <span className="font-semibold">{formatMoney(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </section>

      <OrderSummary lines={summary} title="Totals" />

      <div className="flex flex-wrap gap-3">
        <Link
          href={`/orders/track?ref=${encodeURIComponent(order.orderRef)}`}
          className="inline-flex h-11 items-center rounded-full bg-ai-violet px-6 font-semibold text-[#ffffff]"
        >
          Track order
        </Link>
        <Link
          href="/shop"
          className="inline-flex h-11 items-center rounded-full border border-border px-6 font-semibold"
        >
          Continue shopping
        </Link>
        <Link href="/help" className="inline-flex h-11 items-center px-4 font-semibold text-ai-violet">
          Support
        </Link>
      </div>
    </div>
  );
}

function StatusCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <p className="text-[length:var(--text-label-sm)] uppercase tracking-wide text-outline">{title}</p>
      <p className="mt-1 text-[length:var(--text-label-lg)] font-semibold text-charcoal">{value}</p>
      <p className="mt-2 text-[length:var(--text-label-md)] text-gray">{hint}</p>
    </div>
  );
}

function labelPayment(status: OrderRecord["paymentStatus"]) {
  switch (status) {
    case "pending":
      return "Pending";
    case "unknown":
      return "Unknown";
    case "cod_pending":
      return "COD pending collection";
    case "paid":
      return "Paid";
    case "failed":
      return "Failed";
    default:
      return status;
  }
}

function labelFulfillment(status: OrderRecord["fulfillmentStatus"]) {
  switch (status) {
    case "confirmed":
      return "Confirmed";
    case "processing":
      return "Processing";
    case "shipped":
      return "Shipped";
    case "delivered":
      return "Delivered";
    case "unconfirmed":
      return "Unconfirmed";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}
