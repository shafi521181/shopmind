"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useWishlist } from "@/providers/WishlistProvider";
import {
  getLoyaltySummary,
  getNotificationPreferences,
  listAccountOrders,
  listRecentlyViewed,
} from "@/services/account";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { formatMoney } from "@/lib/format-money";
import { LiveAccountDashboard } from "./LiveAccount";

export function AccountDashboard() {
  if (!checkoutFixturesEnabled()) return <LiveAccountDashboard />;
  return <FixtureAccountDashboard />;
}

function FixtureAccountDashboard() {
  const { user } = useAuth();
  const { snapshot } = useWishlist();
  const orders = useMemo(
    () => (user ? listAccountOrders(user.email) : []),
    [user],
  );
  const loyalty = getLoyaltySummary();
  const prefs = user ? getNotificationPreferences(user.id) : null;
  const recent =
    user && prefs
      ? listRecentlyViewed(user.id, prefs.recentlyViewedConsent)
      : [];

  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-ai-violet/20 bg-soft-violet/30 px-4 py-3 text-[length:var(--text-label-md)]">
        Account data is owned by your session. Fixture adapter only — production APIs must enforce
        ownership server-side.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Orders" value={String(orders.length)} href="/account/orders" />
        <StatCard
          label="Saved items"
          value={String(snapshot.items.length)}
          href="/wishlist"
        />
        <StatCard label="Addresses" value="Manage" href="/account/addresses" />
      </div>

      <section className="rounded-2xl border border-border bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Recent orders</h2>
          <Link href="/account/orders" className="font-semibold text-ai-violet">
            View all
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="mt-3 text-gray">No orders yet for this account email.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {orders.slice(0, 3).map((order) => (
              <li key={order.id} className="flex justify-between gap-3 text-[length:var(--text-body-md)]">
                <Link
                  href={`/account/orders/${order.orderRef}`}
                  className="font-semibold hover:underline"
                >
                  {order.orderRef}
                </Link>
                <span>
                  {formatMoney(order.total)} · {order.fulfillmentStatus}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Loyalty</h2>
        <p className="mt-2 text-[length:var(--text-body-md)] text-gray">{loyalty.message}</p>
        {loyalty.enabled ? (
          <p className="mt-2 text-[length:var(--text-label-md)]">
            Points: {loyalty.points} · Referrals: {loyalty.referrals}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Recently viewed</h2>
        {!prefs?.recentlyViewedConsent ? (
          <p className="mt-2 text-gray">
            Enable recently viewed consent in{" "}
            <Link href="/account/notifications" className="font-semibold text-ai-violet">
              notification preferences
            </Link>
            .
          </p>
        ) : recent.length === 0 ? (
          <p className="mt-2 text-gray">No recently viewed products yet.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {recent.map((p) =>
              p ? (
                <li key={p.id}>
                  <Link href={`/products/${p.slug}`} className="font-semibold hover:underline">
                    {p.title}
                  </Link>
                </li>
              ) : null,
            )}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/account/returns" className="font-semibold text-ai-violet">
          Returns & refunds
        </Link>
        <Link href="/account/security" className="font-semibold text-charcoal">
          Security settings
        </Link>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-border bg-white p-4 shadow-[var(--shadow-soft)] transition hover:border-ai-violet/40"
    >
      <p className="text-[length:var(--text-label-sm)] uppercase tracking-wide text-outline">{label}</p>
      <p className="mt-1 text-[length:var(--text-headline-sm)] font-semibold">{value}</p>
    </Link>
  );
}
