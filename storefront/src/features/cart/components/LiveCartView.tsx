"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { useCurrency } from "@/providers/CurrencyProvider";

export function LiveCartView() {
  const { cart, status, error, pending, updateItem, removeItem, applyCoupon, clearCoupon } = useLiveCart();
  const { displayMoney, currency } = useCurrency();

  function money(minor: number) {
    const settlement = formatMoney({ amount: minor / 100, currency: "BDT" });
    if (currency === "BDT") return settlement;
    const shown = displayMoney(minor / 100, "BDT");
    if (!shown.estimated) return settlement;
    return `${formatMoney({ amount: shown.amount, currency: shown.currency, estimated: true })} (est.) · ${settlement} checkout`;
  }
  const [coupon, setCoupon] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = cart?.items ?? [];
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  async function onCoupon(event: FormEvent) {
    event.preventDefault();
    setCouponError(null);
    try {
      await applyCoupon(coupon);
      setCoupon("");
    } catch (err) {
      setCouponError(err instanceof ApiError ? err.message : "Coupon could not be applied.");
    }
  }

  async function changeQty(itemId: number, quantity: number) {
    setActionError(null);
    try {
      await updateItem(itemId, quantity);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Quantity could not be updated.");
    }
  }

  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="mx-auto w-full max-w-[1360px] px-4 py-8 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <p className="text-sm text-on-surface-variant">Home / Shopping Bag</p>
            <h1 className="font-serif text-4xl text-on-surface">Shopping Bag</h1>
          </div>
          <Link href="/shop" className="text-sm font-semibold text-primary">
            Continue shopping
          </Link>
        </div>

        {status === "loading" ? <p>Loading your bag…</p> : null}
        {status === "error" ? (
          <p role="alert" className="text-error">
            {error ?? "The cart could not be loaded."}
          </p>
        ) : null}
        {actionError ? (
          <p role="alert" className="mb-4 text-error">
            {actionError}
          </p>
        ) : null}

        {status === "ready" && items.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold">Your shopping bag is empty.</p>
            <Link href="/shop" className="mt-4 inline-flex rounded-full bg-primary px-6 py-3 text-white">
              Browse the shop
            </Link>
          </div>
        ) : null}

        {items.length > 0 && cart ? (
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <ul className="space-y-4 rounded-xl bg-white p-4 shadow-sm lg:col-span-8">
              {items.map((item) => (
                <li key={item.id} className="flex gap-4 border-b border-black/5 pb-4 last:border-0">
                  {item.image_url ? (
                    // API media host is not in the Next image allowlist.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.image_alt || item.product_name || item.name || "Product"}
                      className="h-24 w-24 rounded-md object-cover"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-md bg-surface" />
                  )}
                  <div className="min-w-0 flex-1">
                    {item.product_slug ? (
                      <Link href={`/products/${item.product_slug}`} className="font-semibold">
                        {item.product_name || item.name}
                      </Link>
                    ) : (
                      <p className="font-semibold">{item.product_name || item.name}</p>
                    )}
                    <p className="text-sm text-on-surface-variant">{item.name}</p>
                    {item.sku ? <p className="text-sm text-on-surface-variant">SKU {item.sku}</p> : null}
                    <p className="mt-1 text-sm">{money(item.unit_price_amount_minor)} each</p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={pending}
                        onClick={() => void changeQty(item.id, item.quantity - 1)}
                        className="h-8 w-8 rounded bg-primary text-white disabled:opacity-40"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={pending}
                        onClick={() => void changeQty(item.id, item.quantity + 1)}
                        className="h-8 w-8 rounded bg-primary text-white disabled:opacity-40"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => void removeItem(item.id).catch((err: unknown) =>
                          setActionError(err instanceof ApiError ? err.message : "Could not remove item."),
                        )}
                        className="ml-auto text-sm text-error"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="font-semibold">{money(item.line_total_amount_minor)}</p>
                </li>
              ))}
            </ul>

            <aside className="space-y-4 rounded-xl bg-white p-5 shadow-sm lg:col-span-4">
              <p className="text-sm text-on-surface-variant">{count} item{count === 1 ? "" : "s"}</p>
              {(cart.warnings ?? []).map((warning) => (
                <p key={warning} className="text-sm text-error" role="status">
                  {warning}
                </p>
              ))}
              <form onSubmit={onCoupon} className="space-y-2">
                <label htmlFor="coupon" className="text-sm font-semibold">
                  Coupon
                </label>
                <div className="flex gap-2">
                  <input
                    id="coupon"
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-black/10 px-3 py-2"
                    autoComplete="off"
                  />
                  <button type="submit" disabled={pending || coupon.trim() === ""} className="rounded bg-primary px-3 text-white">
                    Apply
                  </button>
                </div>
                {cart.coupon_code ? (
                  <button type="button" className="text-sm underline" onClick={() => void clearCoupon()}>
                    Remove {cart.coupon_code}
                  </button>
                ) : null}
                {couponError ? (
                  <p role="alert" className="text-sm text-error">
                    {couponError}
                  </p>
                ) : null}
              </form>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{money(cart.totals.subtotal_amount_minor)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Discount</dt>
                  <dd>{money(cart.totals.discount_amount_minor)}</dd>
                </div>
                <div className="flex justify-between font-semibold">
                  <dt>Total before shipping</dt>
                  <dd>{money(cart.totals.total_amount_minor)}</dd>
                </div>
              </dl>
              <p className="text-xs text-on-surface-variant">
                Shipping is calculated at checkout from configured methods. It is not included above.
                {currency !== "BDT"
                  ? " Foreign amounts are estimates only — you pay in BDT."
                  : ""}
              </p>
              <Link href="/checkout" className="flex h-12 items-center justify-center rounded-full bg-primary font-semibold text-white">
                Checkout
              </Link>
            </aside>
          </div>
        ) : null}
      </div>
    </main>
  );
}
