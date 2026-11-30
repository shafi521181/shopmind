"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-client";
import { formatMoney } from "@/lib/format-money";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import { useStorefrontSession } from "@/features/account/use-storefront-session";
import { CheckoutLoyaltyRedeem } from "@/features/checkout/components/CheckoutLoyaltyRedeem";
import {
  clampLoyaltyPoints,
  estimateLoyaltyDiscountMinor,
  loyaltyRedeemMessage,
  merchandiseMinor,
  type LoyaltyQuote,
} from "@/features/checkout/lib/loyalty-redeem";
import { liveQuoteShipping, liveStartCheckout, liveSubmitCheckout } from "@/services/live/checkout-api";
import { readTrackingConsent } from "@/lib/tracking/consent";
import { useTracking } from "@/components/tracking/TrackingProvider";
import { rememberPlacedOrder, type PlacedOrder } from "@/services/live/order-session";
import {
  isSafePaymentRedirect,
  liveInitiatePayment,
  livePaymentMethods,
  type PaymentMethodOption,
} from "@/services/live/payments-api";
import { liveLoyaltyQuote } from "@/services/live/rewards-api";

const DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Rajshahi",
  "Khulna",
  "Sylhet",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const;

type ShippingMethod = { code: string; label: string; amount_minor: number };
type PaymentCode = "cod" | "sslcommerz" | "bkash";

export function LiveCheckoutView() {
  const router = useRouter();
  const { cart, status, refresh } = useLiveCart();
  const { displayMoney, currency } = useCurrency();
  const { user } = useStorefrontSession();
  const tracking = useTracking();
  const signedIn = Boolean(user && user.type === "customer");

  function taka(minor: number) {
    return formatMoney({ amount: minor / 100, currency: "BDT" });
  }

  function moneyLine(minor: number) {
    const bdt = taka(minor);
    if (currency === "BDT") return bdt;
    const shown = displayMoney(minor / 100, "BDT");
    if (!shown.estimated) return bdt;
    return `${formatMoney({ amount: shown.amount, currency: shown.currency, estimated: true })} est. · ${bdt} due`;
  }

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [division, setDivision] = useState<string>("Dhaka");
  const [district, setDistrict] = useState("");
  const [area, setArea] = useState("");
  const [line1, setLine1] = useState("");
  const [postal, setPostal] = useState("");
  const [instructions, setInstructions] = useState("");
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [methodCode, setMethodCode] = useState("");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [sandboxDefault, setSandboxDefault] = useState(true);
  const [paymentCode, setPaymentCode] = useState<PaymentCode>("cod");
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submittingRef = useRef(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : `chk-${Date.now()}`,
  );
  const [payIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : `pay-${Date.now()}`,
  );

  const [loyaltyQuote, setLoyaltyQuote] = useState<LoyaltyQuote | null>(null);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [useLoyalty, setUseLoyalty] = useState(false);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);

  const merchandise = merchandiseMinor(
    cart?.totals.subtotal_amount_minor ?? 0,
    cart?.totals.discount_amount_minor ?? 0,
  );

  useEffect(() => {
    let cancelled = false;
    livePaymentMethods()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data?.methods) ? res.data.methods : [];
        setPaymentMethods(list.filter((m) => m.available !== false));
        setSandboxDefault(Boolean(res.data?.sandbox_default));
      })
      .catch(() => {
        if (cancelled) return;
        setSandboxDefault(true);
        setPaymentMethods([
          { code: "cod", label: "Cash on Delivery", type: "offline", available: true },
          { code: "sslcommerz", label: "Card / SSLCommerz", type: "online", available: true, uses_sandbox: true },
          { code: "bkash", label: "bKash", type: "online", available: true, uses_sandbox: true },
        ]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!division) return;
    let cancelled = false;
    setQuoteError(null);
    liveQuoteShipping({ division, district: district || null })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data) ? (res.data as ShippingMethod[]) : [];
        setMethods(list);
        setMethodCode((current) => current || list[0]?.code || "");
        if (list.length === 0) {
          setQuoteError("No shipping method is configured for this division.");
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setMethods([]);
        setQuoteError(err instanceof ApiError ? err.message : "Shipping methods could not be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, [division, district]);

  // Re-quote loyalty whenever merchandise basis changes (cart items / coupon discount).
  useEffect(() => {
    if (!signedIn) {
      setLoyaltyQuote(null);
      setUseLoyalty(false);
      setLoyaltyPoints(0);
      setLoyaltyLoading(false);
      return;
    }

    let cancelled = false;
    setLoyaltyLoading(true);
    liveLoyaltyQuote(merchandise)
      .then((res) => {
        if (cancelled) return;
        const q = res.data;
        setLoyaltyQuote({
          enabled: Boolean(q.enabled),
          available: Number(q.available) || 0,
          max_redeemable: Number(q.max_redeemable) || 0,
          min_redeem: Number(q.min_redeem) || 0,
          points_per_100_minor: Number(q.points_per_100_minor) || 1,
        });
        setLoyaltyPoints((prev) => clampLoyaltyPoints(prev, {
          enabled: Boolean(q.enabled),
          available: Number(q.available) || 0,
          max_redeemable: Number(q.max_redeemable) || 0,
          min_redeem: Number(q.min_redeem) || 0,
          points_per_100_minor: Number(q.points_per_100_minor) || 1,
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setLoyaltyQuote(null);
        setUseLoyalty(false);
        setLoyaltyPoints(0);
      })
      .finally(() => {
        if (!cancelled) setLoyaltyLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [signedIn, merchandise]);

  const selected = methods.find((method) => method.code === methodCode) ?? null;
  const selectedPayment = paymentMethods.find((m) => m.code === paymentCode) ?? null;
  const goods = cart?.totals.total_amount_minor ?? 0;
  const shippingMinor = selected?.amount_minor ?? 0;

  const redeemIntent = useMemo(() => {
    if (!useLoyalty || !loyaltyQuote) return 0;
    const pts = clampLoyaltyPoints(loyaltyPoints, loyaltyQuote);
    if (loyaltyRedeemMessage(loyaltyPoints, loyaltyQuote)) return 0;
    return pts;
  }, [useLoyalty, loyaltyPoints, loyaltyQuote]);

  const loyaltyDiscountEstimate = estimateLoyaltyDiscountMinor(redeemIntent);
  const grand = Math.max(0, goods - loyaltyDiscountEstimate) + (selected ? shippingMinor : 0);
  const isOnline = paymentCode !== "cod";

  async function placeOrder(event: React.FormEvent) {
    event.preventDefault();
    if (busy || submittingRef.current) return;
    setFormError(null);
    if (!cart || (cart.items ?? []).length === 0) {
      setFormError("Your bag is empty.");
      return;
    }
    if (!selected) {
      setFormError("Select a configured shipping method before placing the order.");
      return;
    }
    if (useLoyalty && loyaltyQuote) {
      const msg = loyaltyRedeemMessage(loyaltyPoints, loyaltyQuote);
      if (msg) {
        setFormError(msg);
        return;
      }
    }
    submittingRef.current = true;
    setBusy(true);
    try {
      const trackingConsent = readTrackingConsent();
      void tracking.track("begin_checkout", {
        items: (cart.items ?? []).map((item) => ({
          item_id: String(item.sku || item.product_variant_id || item.id),
          item_name: item.product_name || item.name || undefined,
          quantity: item.quantity,
          price: (item.unit_price_amount_minor ?? 0) / 100,
        })),
        currency: cart.currency_code || "BDT",
        value: (cart.totals?.total_amount_minor ?? 0) / 100,
      });
      const started = await liveStartCheckout({
        email: email || null,
        phone,
        shipping_address: {
          name,
          phone,
          line1,
          line2: instructions || null,
          area: area || null,
          district,
          division,
          postal_code: postal || null,
          country_code: "BD",
        },
        shipping_method_code: selected.code,
        payment_method_code: paymentCode,
        loyalty_points_to_redeem: redeemIntent > 0 ? redeemIntent : 0,
        analytics_consent: trackingConsent.analytics,
        advertising_consent: trackingConsent.advertising,
        idempotency_key: idempotencyKey,
      });
      const token = started.data.checkout_token || started.data.token;
      if (!token) throw new ApiError("Checkout session was not created.", 422);
      const submitted = await liveSubmitCheckout(token, { idempotency_key: idempotencyKey });
      const order = submitted.data as unknown as PlacedOrder;
      if (!order.order_number) throw new ApiError("The order was not confirmed.", 422);
      rememberPlacedOrder(order);
      await refresh();

      if (!isOnline) {
        router.push("/orders/confirmation?payment=pending");
        return;
      }

      let initiated;
      try {
        initiated = await liveInitiatePayment(order.order_number, {
          provider: paymentCode,
          idempotency_key: payIdempotencyKey,
          guest_access_token: order.guest_access_token ?? null,
        });
      } catch (err) {
        if (err instanceof ApiError && err.status === 503 && sandboxDefault) {
          initiated = await liveInitiatePayment(order.order_number, {
            provider: "sandbox",
            idempotency_key: `${payIdempotencyKey}-sandbox`,
            guest_access_token: order.guest_access_token ?? null,
          });
        } else {
          throw err;
        }
      }
      const redirectUrl = initiated.data.redirect_url;
      if (!redirectUrl || !isSafePaymentRedirect(redirectUrl)) {
        rememberPlacedOrder({
          ...order,
          payment_status: order.payment_status ?? "pending",
        });
        throw new ApiError(
          initiated.data.warning ||
            "Payment was initiated but the gateway redirect URL was missing or rejected. Your order is placed and still unpaid.",
          422,
        );
      }

      window.location.assign(redirectUrl);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Checkout failed.");
      setBusy(false);
      submittingRef.current = false;
    }
  }

  const ctaLabel = busy
    ? isOnline
      ? "Starting payment…"
      : "Placing order…"
    : isOnline
      ? "Place order & pay"
      : "Place Cash on Delivery order";

  return (
    <main className="min-h-screen bg-surface">
      <form onSubmit={placeOrder} className="mx-auto grid w-full max-w-[1100px] gap-8 px-4 py-8 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm lg:col-span-7">
          <h1 className="font-serif text-3xl">Checkout</h1>
          <p className="text-sm text-on-surface-variant">
            {isOnline
              ? "Online payment redirects to the gateway. Orders are only marked paid after server-side confirmation."
              : "Cash on Delivery. Payment stays unpaid until collection."}
          </p>
          <label className="block text-sm font-semibold">
            Full name
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Mobile number
            <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Email (optional)
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Division
            <select value={division} onChange={(e) => setDivision(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal">
              {DIVISIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            District
            <input required value={district} onChange={(e) => setDistrict(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Area / Thana
            <input value={area} onChange={(e) => setArea(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Address line
            <input required value={line1} onChange={(e) => setLine1(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Postal code
            <input value={postal} onChange={(e) => setPostal(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Delivery instructions
            <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} className="mt-1 w-full rounded border px-3 py-2 font-normal" />
          </label>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Shipping method</legend>
            {quoteError ? (
              <p role="alert" className="text-sm text-error">
                {quoteError}
              </p>
            ) : null}
            {methods.map((method) => (
              <label key={method.code} className="flex items-center justify-between gap-3 rounded border px-3 py-2">
                <span>
                  <input
                    type="radio"
                    name="shipping"
                    checked={methodCode === method.code}
                    onChange={() => setMethodCode(method.code)}
                  />{" "}
                  {method.label}
                </span>
                <span>{taka(method.amount_minor)}</span>
              </label>
            ))}
          </fieldset>

          <CheckoutLoyaltyRedeem
            loading={loyaltyLoading}
            signedIn={signedIn}
            quote={loyaltyQuote}
            enabled={useLoyalty}
            points={loyaltyPoints}
            onEnabledChange={(next) => {
              setUseLoyalty(next);
              if (next && loyaltyQuote && loyaltyPoints < 1) {
                setLoyaltyPoints(loyaltyQuote.min_redeem || loyaltyQuote.max_redeemable);
              }
            }}
            onPointsChange={setLoyaltyPoints}
          />

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Payment</legend>
            {(paymentMethods.length
              ? paymentMethods
              : ([
                  { code: "cod", label: "Cash on Delivery", type: "offline", available: true },
                ] as PaymentMethodOption[])
            ).map((method) => (
              <label key={method.code} className="flex flex-col gap-1 rounded border px-3 py-2">
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentCode === method.code}
                    onChange={() => setPaymentCode(method.code as PaymentCode)}
                  />
                  {method.label}
                </span>
                {method.uses_sandbox ? (
                  <span className="pl-6 text-xs text-on-surface-variant">
                    SANDBOX — not a real charge until live credentials are configured.
                  </span>
                ) : null}
              </label>
            ))}
            {selectedPayment?.type === "online" ? (
              <p className="rounded border border-dashed px-3 py-2 text-sm text-on-surface-variant">
                After placing the order you will be redirected to pay. Browser return never alone marks the order paid.
              </p>
            ) : null}
          </fieldset>
          {formError ? (
            <p role="alert" className="text-sm text-error">
              {formError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={busy || !selected || status !== "ready"}
            className="h-12 w-full rounded-full bg-primary font-semibold text-white disabled:opacity-50"
          >
            {ctaLabel}
          </button>
        </section>

        <aside className="h-fit space-y-3 rounded-xl bg-white p-5 shadow-sm lg:col-span-5">
          <h2 className="font-semibold">Order summary</h2>
          {status === "loading" ? <p>Loading bag…</p> : null}
          {(cart?.items ?? []).map((item) => (
            <div key={item.id} className="flex justify-between gap-3 text-sm">
              <span>
                {item.product_name || item.name} × {item.quantity}
                {item.sku ? <span className="block text-on-surface-variant">{item.sku}</span> : null}
              </span>
              <span>{moneyLine(item.line_total_amount_minor)}</span>
            </div>
          ))}
          <dl className="space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{moneyLine(cart?.totals.subtotal_amount_minor ?? 0)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Discount</dt>
              <dd>{moneyLine(cart?.totals.discount_amount_minor ?? 0)}</dd>
            </div>
            {loyaltyDiscountEstimate > 0 ? (
              <div className="flex justify-between text-primary">
                <dt>Reward points (est.)</dt>
                <dd>−{moneyLine(loyaltyDiscountEstimate)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>{selected ? moneyLine(selected.amount_minor) : "—"}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total (BDT charged)</dt>
              <dd>{selected ? taka(grand) : "Select shipping"}</dd>
            </div>
            {currency !== "BDT" && selected ? (
              <div className="flex justify-between text-on-surface-variant">
                <dt>Estimated ({currency})</dt>
                <dd>
                  {formatMoney({
                    amount: displayMoney(grand / 100, "BDT").amount,
                    currency,
                    estimated: true,
                  })}
                </dd>
              </div>
            ) : null}
          </dl>
          <p className="text-xs text-on-surface-variant">
            Preview totals include an estimated points discount. The order is created from the server recalculation —
            client balances, discounts and FX rates are never trusted. Payment settles in BDT.
          </p>
          <Link href="/cart" className="text-sm text-primary">
            Back to bag
          </Link>
        </aside>
      </form>
    </main>
  );
}
