"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { recordedTrackingEvents, safeTrackingUrl } from "@/features/orders/tracking-status";
import { liveTrackOrder, type GuestTrackResult } from "@/services/live/customer-orders-api";
import { readPlacedOrder } from "@/services/live/order-session";

function taka(minor?: number | null) {
  return formatMoney({ amount: (minor ?? 0) / 100, currency: "BDT" });
}

export function LiveOrderTrack() {
  const [orderNumber, setOrderNumber] = useState("");
  useEffect(() => {
    const placed = readPlacedOrder();
    if (placed?.order_number) setOrderNumber(placed.order_number);
  }, []);
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<GuestTrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    const placed = readPlacedOrder();
    const token = placed && placed.order_number === orderNumber.trim() ? placed.guest_access_token : undefined;
    if (!phone.trim() && !token) {
      setError("Enter the phone number used at checkout.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await liveTrackOrder({
        order_number: orderNumber.trim(),
        phone: phone.trim() || undefined,
        access_token: token || undefined,
      });
      setResult(response.data);
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.message : "Order could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  const events = result ? recordedTrackingEvents({ timeline: result.timeline, shipments: result.shipments }) : [];

  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-8">
      <h1 className="font-serif text-4xl">Track an order</h1>
      <p className="text-sm text-on-surface-variant">
        Guest orders need the phone used at checkout, or the browser that placed the order. An order number alone is not enough.
        Account orders are available after sign-in.
      </p>
      <form onSubmit={(event) => void verify(event)} className="space-y-3 rounded-xl bg-white p-5 shadow-sm">
        <label className="block text-sm">
          Order number
          <input className="mt-1 w-full rounded-lg border px-3 py-2" value={orderNumber} onChange={(event) => setOrderNumber(event.target.value)} required />
        </label>
        <label className="block text-sm">
          Phone
          <input className="mt-1 w-full rounded-lg border px-3 py-2" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" autoComplete="tel" />
        </label>
        {error ? <p className="text-sm text-error">{error}</p> : null}
        <button type="submit" disabled={busy} className="rounded-full bg-primary px-5 py-2 text-white disabled:opacity-50">
          {busy ? "Checking" : "Check status"}
        </button>
      </form>
      {result ? (
        <section className="space-y-3 rounded-xl bg-white p-5 shadow-sm" aria-live="polite">
          <h2 className="font-semibold">{result.order_number}</h2>
          <p>Order status: {result.status.replaceAll("_", " ")}</p>
          <p>Payment: {result.payment_method_code} · {result.payment_status.replaceAll("_", " ")}</p>
          <p>Fulfillment: {result.fulfillment_status.replaceAll("_", " ")}</p>
          <p>Shipping: {result.shipping_status.replaceAll("_", " ")}</p>
          {result.payment_method_code === "cod" && result.payment_status !== "paid" ? (
            <p className="text-sm text-on-surface-variant">Cash on delivery stays unpaid until collection is recorded.</p>
          ) : null}
          <ul className="space-y-1 text-sm">
            {(result.items ?? []).map((item) => (
              <li key={`${item.sku}-${item.name}`}>
                {item.name} · {item.sku} · Qty {item.quantity}
              </li>
            ))}
          </ul>
          <p className="font-semibold">Total {taka(result.totals?.total_amount_minor)}</p>
          {events.length === 0 ? (
            <p className="text-sm">No additional tracking events have been recorded.</p>
          ) : (
            <ol className="space-y-2 text-sm">
              {events.map((event, index) => (
                <li key={`${event.label}-${index}`}>
                  {event.label}
                  {event.at ? <span className="block text-on-surface-variant">{new Date(event.at).toLocaleString()}</span> : null}
                </li>
              ))}
            </ol>
          )}
          <ul className="space-y-1 text-sm">
            {(result.shipments ?? []).map((shipment, index) => {
              const href = safeTrackingUrl(shipment.tracking_url);
              if (!shipment.tracking_number && !href) return null;
              return (
                <li key={`${shipment.tracking_number ?? "shipment"}-${index}`}>
                  {shipment.tracking_number}
                  {href ? (
                    <a className="ml-2 font-semibold text-primary" href={href} rel="noreferrer">
                      Carrier tracking
                    </a>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      <Link href="/login?next=/account/orders" className="inline-flex text-sm font-semibold text-primary">
        Sign in to view account orders
      </Link>
    </main>
  );
}
