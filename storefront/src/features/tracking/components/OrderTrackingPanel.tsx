"use client";

import Link from "next/link";
import type { OrderTrackingView } from "@/types/tracking";
import { formatMoney } from "@/lib/format-money";
import { cn } from "@/lib/cn";

export function OrderTrackingPanel({ view }: { view: OrderTrackingView }) {
  const { order } = view;

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-white p-5">
      <header className="space-y-1">
        <p className="text-[length:var(--text-label-sm)] uppercase tracking-wide text-outline">
          Verified tracking · {view.source}
        </p>
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold">{order.orderRef}</h2>
        <p className="text-[length:var(--text-body-md)] text-gray">
          Order: <strong>{view.orderStatusLabel}</strong>
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatusChip label="Payment" value={view.paymentStatus} />
        <StatusChip label="Fulfillment" value={view.fulfillmentStatus} />
        <StatusChip label="Shipment" value={view.shipmentStatus} />
      </div>

      <ol className="space-y-4 border-l border-border pl-4">
        {view.timeline.map((event) => (
          <li key={event.id} className="relative">
            <span
              className={cn(
                "absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full border-2 border-white",
                event.state === "complete" && "bg-success",
                event.state === "current" && "bg-ai-violet",
                event.state === "upcoming" && "bg-outline",
                event.state === "attention" && "bg-error",
              )}
              aria-hidden
            />
            <p className="font-semibold text-charcoal">{event.title}</p>
            {event.description ? (
              <p className="text-[length:var(--text-label-md)] text-gray">{event.description}</p>
            ) : null}
            <p className="text-[length:var(--text-label-sm)] text-outline">
              {new Date(event.at).toLocaleString()}
            </p>
          </li>
        ))}
      </ol>

      {view.courier ? (
        <div className="rounded-xl bg-surface-low p-4">
          <p className="font-semibold">Courier tracking</p>
          <p className="text-[length:var(--text-label-md)] text-gray">
            {view.courier.trackingNumber
              ? `Tracking no. ${view.courier.trackingNumber}`
              : "Tracking number provided when available from fulfillment."}
          </p>
          <a
            href={view.courier.href}
            className="mt-2 inline-block font-semibold text-ai-violet"
            rel="noopener noreferrer"
            target="_blank"
          >
            {view.courier.label}
          </a>
          <p className="mt-1 text-[length:var(--text-label-sm)] text-outline">
            External carrier pages are linked only when supplied — we do not fabricate live location.
          </p>
        </div>
      ) : null}

      <div>
        <p className="font-semibold">Items · {formatMoney(order.total)}</p>
        <ul className="mt-2 space-y-1 text-[length:var(--text-label-md)] text-gray">
          {order.lines.map((line, i) => (
            <li key={`${line.title}-${i}`}>
              {line.title} × {line.quantity}
            </li>
          ))}
        </ul>
      </div>

      <ul className="space-y-1 text-[length:var(--text-label-sm)] text-outline">
        {view.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-3">
        <Link href="/help" className="font-semibold text-ai-violet">
          Need help?
        </Link>
        <Link href="/shop" className="font-semibold text-charcoal">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

function StatusChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border px-3 py-2">
      <p className="text-[length:var(--text-label-sm)] uppercase tracking-wide text-outline">{label}</p>
      <p className="font-semibold capitalize">{value.replaceAll("_", " ")}</p>
    </div>
  );
}
