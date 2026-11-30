"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { recordedTrackingEvents, safeTrackingUrl } from "@/features/orders/tracking-status";
import {
  liveCustomerOrder,
  liveCustomerOrders,
  liveCustomerReturns,
  liveOrderSummary,
  liveRequestReturn,
  type CustomerOrderDetail,
  type CustomerOrderSummary,
  type CustomerReturn,
} from "@/services/live/customer-orders-api";
import {
  liveAttachReferral,
  liveCreateReferral,
  liveRewardsBalance,
  type RewardsBalancePayload,
} from "@/services/live/rewards-api";
import { useStorefrontSession } from "@/features/account/use-storefront-session";

function taka(minor?: number | null) {
  return formatMoney({ amount: (minor ?? 0) / 100, currency: "BDT" });
}

function Badge({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-surface px-2.5 py-1 text-[length:var(--text-label-sm)] font-semibold capitalize text-charcoal">
      {children.replaceAll("_", " ")}
    </span>
  );
}

function StaffNotice() {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Customer account required</h2>
      <p className="mt-2 text-[length:var(--text-body-md)] text-gray">
        This browser is signed in as staff. Customer orders, tracking, and returns stay on the customer account.
      </p>
    </div>
  );
}

function Skeleton() {
  return <div className="h-24 animate-pulse rounded-2xl bg-surface" />;
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-5">
      <p className="text-[length:var(--text-body-md)]">{message}</p>
      <button type="button" className="mt-3 font-semibold text-ai-violet" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function LiveAccountDashboard() {
  const { user } = useStorefrontSession();
  const [counts, setCounts] = useState<{ total: number; pending: number; delivered: number } | null>(null);
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [rewards, setRewards] = useState<RewardsBalancePayload | null>(null);
  const [referralCode, setReferralCode] = useState("");
  const [rewardsMsg, setRewardsMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user || user.type !== "customer") return;
    let cancelled = false;
    setLoading(true);
    Promise.all([liveOrderSummary(), liveCustomerOrders(1), liveRewardsBalance().catch(() => null)])
      .then(([summary, list, bal]) => {
        if (cancelled) return;
        setCounts(summary.data);
        setOrders(list.data.slice(0, 3));
        setRewards(bal?.data ?? null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Orders could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, attempt]);

  if (!user) return null;
  if (user.type !== "customer") return <StaffNotice />;

  const ownedCode = rewards?.referrals?.find((r) => !r.referee_user_id)?.code;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-white p-5">
        <p className="text-[length:var(--text-label-sm)] text-outline">Account</p>
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold">{user.name}</h2>
        <p className="text-[length:var(--text-body-md)] text-gray">{user.email}</p>
      </section>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Total orders" value={counts ? String(counts.total) : "—"} />
        <Stat label="Pending" value={counts ? String(counts.pending) : "—"} />
        <Stat label="Delivered" value={counts ? String(counts.delivered) : "—"} />
      </div>
      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Loyalty & referrals</h2>
        {!rewards ? (
          <p className="mt-2 text-gray">Loyalty balances load from the rewards API when available.</p>
        ) : (
          <div className="mt-3 space-y-3 text-[length:var(--text-body-md)]">
            <p>
              Points balance:{" "}
              <span className="font-semibold tabular-nums">{rewards.loyalty.points_balance}</span>
              {rewards.rules?.loyalty_enabled === false ? " (program paused)" : null}
            </p>
            <p className="text-gray">
              Points earn after verified payment. Redemption is applied server-side at checkout — never trust
              client totals.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="rounded-full bg-inverse px-4 py-2 text-[length:var(--text-label-md)] font-semibold text-white"
                onClick={() =>
                  void liveCreateReferral()
                    .then((res) => {
                      setRewardsMsg(`Your code: ${res.data.code}`);
                      setAttempt((n) => n + 1);
                    })
                    .catch((err: unknown) =>
                      setRewardsMsg(err instanceof ApiError ? err.message : "Could not create referral code."),
                    )
                }
              >
                {ownedCode ? `Code ${ownedCode}` : "Get referral code"}
              </button>
              <input
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                placeholder="Enter a friend’s code"
                className="rounded-full border border-border px-3 py-2 text-[length:var(--text-label-md)]"
              />
              <button
                type="button"
                className="rounded-full border border-border px-4 py-2 text-[length:var(--text-label-md)] font-semibold"
                onClick={() =>
                  void liveAttachReferral(referralCode.trim())
                    .then(() => {
                      setRewardsMsg("Referral attached. Reward grants after their qualifying paid order.");
                      setAttempt((n) => n + 1);
                    })
                    .catch((err: unknown) =>
                      setRewardsMsg(err instanceof ApiError ? err.message : "Could not attach referral."),
                    )
                }
              >
                Attach code
              </button>
            </div>
            {rewardsMsg ? <p className="text-[length:var(--text-label-md)] text-primary">{rewardsMsg}</p> : null}
          </div>
        )}
      </section>
      <section className="rounded-2xl border border-border bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Recent orders</h2>
          <Link href="/account/orders" className="font-semibold text-ai-violet">
            View all
          </Link>
        </div>
        {loading ? <div className="mt-3"><Skeleton /></div> : null}
        {error ? <div className="mt-3"><LoadError message={error} onRetry={() => setAttempt((value) => value + 1)} /></div> : null}
        {!loading && !error && orders.length === 0 ? <p className="mt-3 text-gray">No orders yet.</p> : null}
        <ul className="mt-3 space-y-2">
          {orders.map((order) => (
            <li key={order.order_number} className="flex flex-wrap items-center justify-between gap-3 text-[length:var(--text-body-md)]">
              <Link href={`/account/orders/${encodeURIComponent(order.order_number)}`} className="font-semibold hover:underline">
                {order.order_number}
              </Link>
              <span>
                {taka(order.total_amount_minor)} · {order.status.replaceAll("_", " ")}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <nav className="flex flex-wrap gap-3" aria-label="Account actions">
        <Action href="/account/orders">Order history</Action>
        <Action href="/orders/track">Track an order</Action>
        <Action href="/account/returns">Returns</Action>
        <Action href="/account/addresses">Addresses</Action>
        <Action href="/account/profile">Profile</Action>
      </nav>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4">
      <p className="text-[length:var(--text-label-sm)] text-outline">{label}</p>
      <p className="text-[length:var(--text-headline-sm)] font-semibold">{value}</p>
    </div>
  );
}

function Action({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="rounded-full border border-border bg-white px-4 py-2 font-semibold text-charcoal">
      {children}
    </Link>
  );
}

export function LiveOrdersList() {
  const { user } = useStorefrontSession();
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<CustomerOrderSummary[]>([]);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user || user.type !== "customer") return;
    let cancelled = false;
    setLoading(true);
    liveCustomerOrders(page)
      .then((response) => {
        if (cancelled) return;
        setRows(response.data);
        setLastPage(response.meta?.last_page ?? 1);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Orders could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, page, attempt]);

  if (!user) return null;
  if (user.type !== "customer") return <StaffNotice />;
  if (loading) return <Skeleton />;
  if (error) return <LoadError message={error} onRetry={() => setAttempt((value) => value + 1)} />;
  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">No orders yet</h2>
        <Link href="/shop" className="mt-2 inline-flex font-semibold text-ai-violet">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {rows.map((order) => (
          <li key={order.order_number} className="rounded-2xl border border-border bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {order.preview?.image_url ? (
                <img
                  src={order.preview.image_url}
                  alt={order.preview.image_alt || order.preview.name || ""}
                  className="h-16 w-16 rounded-xl object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{order.order_number}</p>
                <p className="text-[length:var(--text-label-md)] text-gray">
                  {order.placed_at ? new Date(order.placed_at).toLocaleString() : "Date unavailable"} · {taka(order.total_amount_minor)}
                </p>
                <p className="mt-1 text-[length:var(--text-label-md)] text-gray">{order.preview?.name}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge>{order.payment_status}</Badge>
                  <Badge>{order.fulfillment_status}</Badge>
                  <Badge>{order.status}</Badge>
                </div>
              </div>
              <div className="flex gap-3">
                <Link href={`/account/orders/${encodeURIComponent(order.order_number)}`} className="font-semibold text-ai-violet">
                  View details
                </Link>
                <Link href={`/account/orders/${encodeURIComponent(order.order_number)}#tracking`} className="font-semibold text-charcoal">
                  Track order
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {lastPage > 1 ? (
        <div className="flex items-center justify-between">
          <button type="button" className="font-semibold disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
            Previous
          </button>
          <span className="text-[length:var(--text-label-md)] text-gray">
            Page {page} of {lastPage}
          </span>
          <button type="button" className="font-semibold disabled:opacity-40" disabled={page >= lastPage} onClick={() => setPage((value) => value + 1)}>
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function LiveOrderDetail({ orderRef }: { orderRef: string }) {
  const { user } = useStorefrontSession();
  const [order, setOrder] = useState<CustomerOrderDetail | null>(null);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [reason, setReason] = useState("changed_mind");
  const [note, setNote] = useState("");
  const [qty, setQty] = useState<Record<number, number>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || user.type !== "customer") return;
    let cancelled = false;
    setLoading(true);
    Promise.all([liveCustomerOrder(orderRef), liveCustomerReturns()])
      .then(([detail, list]) => {
        if (cancelled) return;
        setOrder(detail.data);
        setReturns(list.data.filter((row) => row.order_number === detail.data.order_number));
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "This order could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, orderRef, attempt]);

  if (!user) return null;
  if (user.type !== "customer") return <StaffNotice />;
  if (loading) return <Skeleton />;
  if (error || !order) return <LoadError message={error ?? "This order could not be loaded."} onRetry={() => setAttempt((value) => value + 1)} />;

  const events = recordedTrackingEvents({
    timeline: order.timeline,
    shipments: order.shipments,
  });
  const eligible = order.fulfillment_status === "fulfilled" || order.fulfillment_status === "partial";
  const address = order.shipping_address;

  async function submitReturn() {
    if (!order) return;
    const items = (order.items ?? [])
      .map((item) => ({ order_item_id: item.id, quantity: qty[item.id] ?? 0 }))
      .filter((item) => item.quantity > 0);
    if (!items.length) {
      setFormError("Choose a return quantity.");
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      await liveRequestReturn({
        order_number: order.order_number,
        reason_code: reason,
        customer_note: note || undefined,
        items,
      });
      setAttempt((value) => value + 1);
      setNote("");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "The return could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">{order.order_number}</h2>
        <p className="mt-1 text-[length:var(--text-label-md)] text-gray">
          {order.placed_at ? new Date(order.placed_at).toLocaleString() : "Date unavailable"}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge>{order.status}</Badge>
          <Badge>{`Payment ${order.payment_status}`}</Badge>
          <Badge>{order.fulfillment_status}</Badge>
        </div>
        <p className="mt-3 text-[length:var(--text-body-md)]">
          Payment method: {order.payment_method_code || "Unavailable"}
        </p>
        {order.payment_method_code === "cod" && order.payment_status !== "paid" ? (
          <p className="mt-1 text-[length:var(--text-label-md)] text-gray">
            Cash on delivery stays unpaid until collection is recorded.
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Items</h2>
        <ul className="mt-3 space-y-3">
          {(order.items ?? []).map((item) => (
            <li key={item.id} className="flex flex-col gap-1 text-[length:var(--text-body-md)] sm:flex-row sm:justify-between">
              <span>
                {item.product_name || item.name}
                {item.variant_name ? <span className="block text-gray">{item.variant_name}</span> : null}
                {item.sku ? <span className="block text-gray">{item.sku}</span> : null}
                <span className="block text-gray">Qty {item.quantity}</span>
              </span>
              <span>
                {taka(item.unit_price_amount_minor)} each · {taka(item.line_total_amount_minor)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 text-[length:var(--text-body-md)]">
          <Row label="Subtotal" value={taka(order.totals.subtotal_amount_minor)} />
          <Row label="Discount" value={taka(order.totals.discount_amount_minor)} />
          <Row label="Shipping" value={taka(order.totals.shipping_amount_minor)} />
          <Row label="Total" value={taka(order.totals.total_amount_minor)} />
        </dl>
      </section>

      {address ? (
        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="font-semibold">Shipping address</h2>
          <p className="mt-2 text-[length:var(--text-body-md)]">
            {address.name} · {address.phone}
            <br />
            {address.line1}
            {address.line2 ? `, ${address.line2}` : ""}
            {address.area ? `, ${address.area}` : ""}
            <br />
            {address.district}, {address.division} {address.postal_code}
          </p>
        </section>
      ) : null}

      <section id="tracking" className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Tracking</h2>
        <p className="mt-2 text-[length:var(--text-body-md)]">
          Current order status: {order.status.replaceAll("_", " ")}. Fulfillment: {order.fulfillment_status.replaceAll("_", " ")}. Shipping: {order.shipping_status.replaceAll("_", " ")}.
        </p>
        {events.length === 0 ? (
          <p className="mt-2 text-gray">No additional tracking events have been recorded.</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {events.map((event, index) => (
              <li key={`${event.label}-${index}`}>
                {event.label}
                {event.at ? <span className="block text-gray">{new Date(event.at).toLocaleString()}</span> : null}
              </li>
            ))}
          </ol>
        )}
        <ul className="mt-3 space-y-2">
          {(order.shipments ?? []).map((shipment, index) => {
            const href = safeTrackingUrl(shipment.tracking_url);
            if (!shipment.tracking_number && !href) return null;
            return (
              <li key={`${shipment.tracking_number ?? "shipment"}-${index}`}>
                {shipment.carrier_code ? `${shipment.carrier_code} · ` : ""}
                {shipment.tracking_number}
                {href ? (
                  <a href={href} className="ml-2 font-semibold text-ai-violet" rel="noreferrer">
                    Carrier tracking
                  </a>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5">
        <h2 className="font-semibold">Returns</h2>
        {returns.length ? (
          <ul className="mt-3 space-y-2">
            {returns.map((row) => (
              <li key={row.return_number}>
                {row.return_number} · {row.status.replaceAll("_", " ")}
                {row.refunds.length ? ` · Refund ${row.refunds.map((refund) => refund.status).join(", ")}` : " · No refund record"}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-gray">No return requests for this order.</p>
        )}
        {eligible ? (
          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submitReturn();
            }}
          >
            {(order.items ?? []).map((item) => {
              const max = Math.max(0, (item.quantity_shipped ?? 0) - (item.quantity_cancelled ?? 0));
              return (
                <label key={item.id} className="block text-[length:var(--text-body-md)]">
                  {item.name} · returnable {max}
                  <input
                    className="mt-1 w-24 rounded-lg border border-border px-2 py-1"
                    type="number"
                    min={0}
                    max={max}
                    value={qty[item.id] ?? 0}
                    onChange={(event) => setQty((current) => ({ ...current, [item.id]: Number(event.target.value) }))}
                  />
                </label>
              );
            })}
            <label className="block">
              Reason
              <input className="mt-1 w-full rounded-lg border border-border px-3 py-2" value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <label className="block">
              Explanation
              <textarea className="mt-1 w-full rounded-lg border border-border px-3 py-2" value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            {formError ? <p className="text-error">{formError}</p> : null}
            <button type="submit" disabled={busy} className="rounded-full bg-charcoal px-4 py-2 font-semibold text-white disabled:opacity-50">
              {busy ? "Submitting" : "Request return"}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-[length:var(--text-body-md)] text-gray">
            This order is not eligible for return. Fulfillment status is {order.fulfillment_status.replaceAll("_", " ")}.
          </p>
        )}
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function LiveReturnsList() {
  const { user } = useStorefrontSession();
  const [rows, setRows] = useState<CustomerReturn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user || user.type !== "customer") return;
    let cancelled = false;
    setLoading(true);
    liveCustomerReturns()
      .then((response) => {
        if (cancelled) return;
        setRows(response.data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Returns could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, attempt]);

  if (!user) return null;
  if (user.type !== "customer") return <StaffNotice />;
  if (loading) return <Skeleton />;
  if (error) return <LoadError message={error} onRetry={() => setAttempt((value) => value + 1)} />;

  return (
    <div className="space-y-4">
      <p className="text-[length:var(--text-body-md)] text-gray">
        A return can be requested only when the shop has marked the order fulfilled. Refund status appears after a refund record exists.
      </p>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white p-5">
          <p>No return requests yet.</p>
          <Link href="/account/orders" className="mt-2 inline-flex font-semibold text-ai-violet">
            Choose an order
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.return_number} className="rounded-2xl border border-border bg-white p-4">
              <p className="font-semibold">{row.return_number}</p>
              <p className="text-gray">
                {row.order_number} · {row.status.replaceAll("_", " ")}
              </p>
              <p className="mt-1">
                {row.refunds.length
                  ? `Refund ${row.refunds.map((refund) => `${refund.status} ${taka(refund.amount_minor)}`).join(", ")}`
                  : "No refund record"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
