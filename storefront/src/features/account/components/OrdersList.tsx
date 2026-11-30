"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { listAccountOrders } from "@/services/account";
import { LiveOrdersList } from "./LiveAccount";
import { formatMoney } from "@/lib/format-money";
import { EmptyState } from "@/components/ui/EmptyState";

export function OrdersList() {
  if (!checkoutFixturesEnabled()) return <LiveOrdersList />;
  return <FixtureOrdersList />;
}

function FixtureOrdersList() {
  const { user } = useAuth();
  const orders = useMemo(
    () => (user ? listAccountOrders(user.email) : []),
    [user],
  );

  if (!orders.length) {
    return (
      <EmptyState
        title="No orders yet"
        description="Orders placed with this account email appear here."
        action={
          <Link href="/shop" className="font-semibold text-ai-violet underline">
            Continue shopping
          </Link>
        }
      />
    );
  }

  return (
    <ul className="space-y-3">
      {orders.map((order) => (
        <li key={order.id} className="rounded-2xl border border-border bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link
                href={`/account/orders/${encodeURIComponent(order.orderRef)}`}
                className="text-[length:var(--text-label-lg)] font-semibold hover:underline"
              >
                {order.orderRef}
              </Link>
              <p className="text-[length:var(--text-label-md)] text-gray">
                {new Date(order.createdAt).toLocaleString()} · Payment{" "}
                {order.paymentStatus} · Fulfillment {order.fulfillmentStatus}
              </p>
            </div>
            <p className="font-bold">{formatMoney(order.total)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
