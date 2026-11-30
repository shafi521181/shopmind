"use client";

import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { getAccountOrder } from "@/services/account";
import { LiveOrderDetail } from "./LiveAccount";
import { formatMoney } from "@/lib/format-money";
import { EmptyState } from "@/components/ui/EmptyState";

export function OrderDetail({ orderRef }: { orderRef: string }) {
  if (!checkoutFixturesEnabled()) return <LiveOrderDetail orderRef={orderRef} />;
  return <FixtureOrderDetail orderRef={orderRef} />;
}

function FixtureOrderDetail({ orderRef }: { orderRef: string }) {
  const { user } = useAuth();
  const order = user ? getAccountOrder(user.email, orderRef) : null;

  if (!order) {
    return (
      <EmptyState
        title="Order not found"
        description="No order for this account matched that reference."
        action={
          <Link href="/account/orders" className="font-semibold text-ai-violet underline">
            Back to orders
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-white p-5">
      <h2 className="text-[length:var(--text-headline-sm)] font-semibold">{order.orderRef}</h2>
      <p className="text-[length:var(--text-body-md)] text-gray">
        Payment: <strong>{order.paymentStatus}</strong> · Fulfillment:{" "}
        <strong>{order.fulfillmentStatus}</strong>
      </p>
      <ul className="space-y-2">
        {order.lines.map((line, i) => (
          <li key={`${line.title}-${i}`} className="flex justify-between gap-3">
            <span>
              {line.title} · {line.variantLabel} × {line.quantity}
            </span>
            <span className="font-semibold">{formatMoney(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <p className="font-bold">Total {formatMoney(order.total)}</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/account/returns" className="font-semibold text-ai-violet">
          Start a return
        </Link>
        <Link
          href={`/orders/track?ref=${encodeURIComponent(order.orderRef)}`}
          className="font-semibold text-charcoal"
        >
          Track
        </Link>
      </div>
    </div>
  );
}
