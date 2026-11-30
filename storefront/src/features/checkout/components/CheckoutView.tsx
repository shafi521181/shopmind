"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCommerce } from "@/providers/CommerceProvider";
import { buildCartSnapshot } from "@/services/cart";
import {
  createEmptyDraft,
  placeOrder,
  validateCheckoutDraft,
} from "@/services/checkout";
import {
  areasFor,
  bangladeshLocations,
  districtsFor,
} from "@/data/fixtures/bangladesh-locations";
import {
  fixturePaymentMethods,
  fixtureShippingMethods,
} from "@/data/fixtures/shipping";
import { CHECKOUT_DRAFT_KEY } from "@/config/checkout";
import type { CheckoutDraft } from "@/types/checkout";
import { OrderSummary } from "@/components/commerce/OrderSummary";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { EmptyState } from "@/components/ui/EmptyState";
import type { OrderSummaryLine } from "@/types/commerce";
import { cn } from "@/lib/cn";

export function CheckoutView({ initialCoupon }: { initialCoupon?: string }) {
  const router = useRouter();
  const { cartLines, clearCart, hydrated } = useCommerce();
  const [draft, setDraft] = useState<CheckoutDraft>(() => createEmptyDraft());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [couponCode] = useState(initialCoupon);
  const submittedRef = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CheckoutDraft;
        setDraft({
          ...parsed,
          idempotencyKey: parsed.idempotencyKey || crypto.randomUUID(),
        });
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  const snapshot = useMemo(
    () =>
      buildCartSnapshot(cartLines, {
        couponCode,
        shippingMethodId: draft.shippingMethodId,
      }),
    [cartLines, couponCode, draft.shippingMethodId],
  );

  const summaryLines: OrderSummaryLine[] = [
    { id: "sub", label: "Subtotal", amount: snapshot.subtotal },
    ...(snapshot.discount.amount
      ? [
          {
            id: "disc",
            label: "Discount",
            amount: {
              amount: -snapshot.discount.amount,
              currency: snapshot.discount.currency,
            },
            emphasis: "discount" as const,
          },
        ]
      : []),
    {
      id: "ship",
      label: "Shipping",
      amount: snapshot.shippingEstimate ?? { amount: 0, currency: "BDT" },
    },
    { id: "total", label: "Total", amount: snapshot.total, emphasis: "total" },
  ];

  const districts = districtsFor(draft.address.division);
  const areas = areasFor(draft.address.division, draft.address.district);

  const patch = <K extends keyof CheckoutDraft>(key: K, value: CheckoutDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[String(key)];
      return next;
    });
  };

  const patchAddress = (key: keyof CheckoutDraft["address"], value: string) => {
    setDraft((prev) => {
      const address = { ...prev.address, [key]: value };
      if (key === "division") {
        const firstDistrict = districtsFor(value)[0];
        address.district = firstDistrict?.name ?? "";
        address.area = firstDistrict?.areas[0] ?? "";
      }
      if (key === "district") {
        address.area = areasFor(prev.address.division, value)[0] ?? "";
      }
      return { ...prev, address };
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[`address.${key}`];
      return next;
    });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submittedRef.current) return;

    const errors = validateCheckoutDraft(draft);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setFormError("Fix the highlighted fields.");
      return;
    }
    if (!snapshot.checkoutAllowed) {
      setFormError("Cart has unavailable items. Return to bag to fix them.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    submittedRef.current = true;

    const result = await placeOrder({
      draft: {
        ...draft,
        mode: draft.authIntent ? "authenticated" : "guest",
      },
      cartLines: cartLines.map((l) => ({
        id: l.id,
        productId: l.productId,
        variantId: l.variantId,
        quantity: l.quantity,
      })),
      couponCode,
      idempotencyKey: draft.idempotencyKey,
    });

    setSubmitting(false);

    if (!result.ok) {
      submittedRef.current = false;
      setFormError(result.message);
      if (result.fieldErrors) setFieldErrors(result.fieldErrors);
      if (result.code === "reservation_expired" || result.code === "unavailable") {
        // keep cart — user must resolve
      }
      // Refresh idempotency only on hard failure (not duplicate)
      if (result.code !== "duplicate") {
        patch("idempotencyKey", crypto.randomUUID());
      }
      return;
    }

    clearCart();
    sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
    router.push(
      `/orders/confirmation?ref=${encodeURIComponent(result.orderRef)}&token=${encodeURIComponent(result.accessToken)}`,
    );
  };

  if (!hydrated) return <p className="text-gray">Loading checkout…</p>;

  if (!cartLines.length) {
    return (
      <EmptyState
        title="Nothing to checkout"
        description="Your bag is empty. Add products before checkout."
        action={
          <Link href="/shop" className="font-semibold text-ai-violet underline">
            Continue shopping
          </Link>
        }
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12" noValidate>
      <div className="space-y-6 lg:col-span-7">
        <p className="rounded-xl border border-promo-orange/30 bg-white px-4 py-3 text-[length:var(--text-label-md)]">
          Development checkout adapter — payments are <strong>not</strong> processed in the
          browser. Orders are fixture-marked, not live store orders.
        </p>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Checkout as</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={!draft.authIntent ? "soft" : "outline"}
              onClick={() => {
                patch("authIntent", false);
                patch("mode", "guest");
              }}
            >
              Continue as guest
            </Button>
            <Button
              type="button"
              size="sm"
              variant={draft.authIntent ? "soft" : "outline"}
              onClick={() => {
                patch("authIntent", true);
                patch("mode", "authenticated");
              }}
            >
              Sign in for faster checkout
            </Button>
          </div>
          {draft.authIntent ? (
            <p className="mt-3 text-[length:var(--text-label-md)] text-gray">
              Signed-in checkout syncs when the auth API is connected. You can continue as guest
              now.{" "}
              <Link href="/login" className="font-semibold text-ai-violet">
                Go to sign in
              </Link>
            </p>
          ) : null}
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Contact</h2>
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={draft.email}
            error={fieldErrors.email}
            onChange={(e) => patch("email", e.target.value)}
          />
          <Input
            label="Full name"
            name="name"
            autoComplete="name"
            required
            value={draft.contactName}
            error={fieldErrors.contactName}
            onChange={(e) => patch("contactName", e.target.value)}
          />
          <Input
            label="Mobile"
            name="tel"
            type="tel"
            autoComplete="tel"
            inputMode="numeric"
            placeholder="01XXXXXXXXX"
            required
            value={draft.phone}
            error={fieldErrors.phone}
            onChange={(e) => patch("phone", e.target.value)}
          />
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[length:var(--text-headline-sm)] font-semibold">
              Delivery address
            </h2>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  address: {
                    ...prev.address,
                    name: prev.contactName,
                    phone: prev.phone,
                  },
                }))
              }
            >
              Use contact details
            </Button>
          </div>
          <Input
            label="Recipient name"
            name="shipping_name"
            autoComplete="shipping name"
            value={draft.address.name}
            error={fieldErrors["address.name"]}
            onChange={(e) => patchAddress("name", e.target.value)}
          />
          <Input
            label="Delivery phone"
            name="shipping_tel"
            type="tel"
            autoComplete="shipping tel"
            value={draft.address.phone}
            error={fieldErrors["address.phone"]}
            onChange={(e) => patchAddress("phone", e.target.value)}
          />
          <Input
            label="Address line"
            name="shipping_address_line1"
            autoComplete="shipping address-line1"
            value={draft.address.addressLine1}
            error={fieldErrors["address.addressLine1"]}
            onChange={(e) => patchAddress("addressLine1", e.target.value)}
          />
          <Input
            label="Apartment / landmark (optional)"
            name="shipping_address_line2"
            autoComplete="shipping address-line2"
            value={draft.address.addressLine2 ?? ""}
            onChange={(e) => patchAddress("addressLine2", e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Select
              label="Division"
              name="shipping_division"
              autoComplete="shipping address-level1"
              value={draft.address.division}
              error={fieldErrors["address.division"]}
              options={bangladeshLocations.map((d) => ({
                value: d.division,
                label: d.division,
              }))}
              onChange={(e) => patchAddress("division", e.target.value)}
            />
            <Select
              label="District"
              name="shipping_district"
              autoComplete="shipping address-level2"
              value={draft.address.district}
              error={fieldErrors["address.district"]}
              options={districts.map((d) => ({ value: d.name, label: d.name }))}
              onChange={(e) => patchAddress("district", e.target.value)}
            />
            <Select
              label="Area"
              name="shipping_area"
              value={draft.address.area}
              error={fieldErrors["address.area"]}
              options={areas.map((a) => ({ value: a, label: a }))}
              onChange={(e) => patchAddress("area", e.target.value)}
            />
          </div>
          <Input
            label="Postal code (optional)"
            name="shipping_postal_code"
            autoComplete="shipping postal-code"
            value={draft.address.postalCode ?? ""}
            onChange={(e) => patchAddress("postalCode", e.target.value)}
          />
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Shipping method</h2>
          <div className="space-y-2">
            {fixtureShippingMethods.map((method) => (
              <label
                key={method.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-xl border p-3",
                  draft.shippingMethodId === method.id
                    ? "border-ai-violet bg-soft-violet/30"
                    : "border-border",
                )}
              >
                <input
                  type="radio"
                  name="shipping"
                  className="mt-1"
                  checked={draft.shippingMethodId === method.id}
                  onChange={() => patch("shippingMethodId", method.id)}
                />
                <span>
                  <span className="block font-semibold">{method.label}</span>
                  <span className="block text-[length:var(--text-label-md)] text-gray">
                    {method.description} · {method.etaLabel}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Payment</h2>
          <div className="space-y-2">
            {fixturePaymentMethods.map((method) => (
              <label
                key={method.id}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-xl border p-3",
                  draft.paymentMethodId === method.id
                    ? "border-ai-violet bg-soft-violet/30"
                    : "border-border",
                )}
              >
                <input
                  type="radio"
                  name="payment"
                  className="mt-1"
                  checked={draft.paymentMethodId === method.id}
                  onChange={() => patch("paymentMethodId", method.id)}
                />
                <span>
                  <span className="block font-semibold">{method.label}</span>
                  <span className="block text-[length:var(--text-label-md)] text-gray">
                    {method.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Review</h2>
          <ul className="mt-3 space-y-2 text-[length:var(--text-body-md)] text-gray">
            {snapshot.lines.map((l) => (
              <li key={l.id}>
                {l.title} · {l.variantLabel} × {l.quantity}
              </li>
            ))}
          </ul>
          {formError ? (
            <p className="mt-3 text-[length:var(--text-label-md)] text-error" role="alert">
              {formError}
            </p>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            fullWidth
            size="lg"
            className="mt-4"
            loading={submitting}
            disabled={submitting || !snapshot.checkoutAllowed}
          >
            Place order
          </Button>
          <p className="mt-2 text-[length:var(--text-label-sm)] text-outline">
            Duplicate clicks are blocked with an idempotency key. Online payment stays pending
            until a server confirms — never assumed paid in the browser.
          </p>
        </section>
      </div>

      <aside className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
        <OrderSummary lines={summaryLines} title="Order summary" />
        <Link
          href="/cart"
          className="mt-4 inline-block text-[length:var(--text-label-md)] font-semibold text-ai-violet"
        >
          Edit bag
        </Link>
      </aside>
    </form>
  );
}

