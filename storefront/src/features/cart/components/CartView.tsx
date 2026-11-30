"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCommerce } from "@/providers/CommerceProvider";
import { buildCartSnapshot, validateCouponCode } from "@/services/cart";
import { QuantitySelector } from "@/components/commerce/QuantitySelector";
import { OrderSummary } from "@/components/commerce/OrderSummary";
import { ProductAvailability } from "@/components/commerce/ProductAvailability";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { AIEntryPoint } from "@/components/ai/AIEntryPoint";
import { formatMoney } from "@/lib/format-money";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import type { OrderSummaryLine } from "@/types/commerce";

export function CartView() {
  const {
    cartLines,
    savedLines,
    hydrated,
    updateQuantity,
    changeVariant,
    removeFromCart,
    saveForLater,
    moveSavedToCart,
    removeSaved,
  } = useCommerce();
  const { push } = useToast();
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState<string | undefined>();

  const snapshot = useMemo(
    () => buildCartSnapshot(cartLines, { couponCode }),
    [cartLines, couponCode],
  );

  const summaryLines: OrderSummaryLine[] = [
    { id: "sub", label: "Subtotal", amount: snapshot.subtotal },
    ...(snapshot.discount.amount
      ? [
          {
            id: "disc",
            label:
              snapshot.coupon.status === "applied"
                ? `Discount (${snapshot.coupon.code})`
                : "Discount",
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
      label: snapshot.shippingEstimateNote ?? "Shipping estimate",
      amount: snapshot.shippingEstimate ?? { amount: 0, currency: "BDT" },
    },
    {
      id: "total",
      label: "Estimated total",
      amount: snapshot.total,
      emphasis: "total",
    },
  ];

  if (!hydrated) {
    return <p className="text-gray">Loading bag…</p>;
  }

  if (!snapshot.lines.length) {
    return (
      <div className="space-y-8">
        <EmptyState
          title="Your bag is empty"
          description="Continue shopping — classic browse still works without AI."
          action={
            <Link href="/shop" className="font-semibold text-ai-violet underline">
              Continue shopping
            </Link>
          }
        />
        {savedLines.length ? (
          <SavedSection
            savedLines={savedLines}
            onMove={(id) => {
              const r = moveSavedToCart(id);
              if (!r.ok) push({ title: "Couldn’t move item", description: r.message, tone: "error" });
            }}
            onRemove={removeSaved}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <p className="rounded-xl border border-ai-violet/20 bg-soft-violet/30 px-4 py-3 text-[length:var(--text-label-md)] text-charcoal">
          Development cart adapter ({snapshot.source}) — totals are fixture-derived, not live
          commerce.
        </p>

        {snapshot.warnings.map((w) => (
          <p key={w} className="text-[length:var(--text-label-md)] text-error" role="alert">
            {w}
          </p>
        ))}

        <ul className="space-y-4">
          {snapshot.lines.map((line) => (
            <li
              key={line.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 sm:flex-row"
            >
              <Link
                href={line.slug ? `/products/${line.slug}` : "/shop"}
                className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-surface-low"
              >
                <Image src={line.imageUrl} alt={line.imageAlt} fill sizes="112px" className="object-cover" />
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={line.slug ? `/products/${line.slug}` : "/shop"}
                      className="text-[length:var(--text-label-lg)] font-semibold text-charcoal hover:underline"
                    >
                      {line.title}
                    </Link>
                    <p className="text-[length:var(--text-label-md)] text-gray">
                      {line.variantLabel} · SKU {line.sku}
                    </p>
                    <ProductAvailability status={line.availability} />
                    {line.issues.length ? (
                      <p className="text-[length:var(--text-label-sm)] text-error">
                        {line.issues.join(", ").replaceAll("_", " ")}
                      </p>
                    ) : null}
                  </div>
                  <p className="text-[length:var(--text-price)] font-bold">
                    {formatMoney(line.lineTotal)}
                  </p>
                </div>

                {line.variantOptions.length > 1 ? (
                  <label className="block text-[length:var(--text-label-md)]">
                    <span className="mb-1 block font-semibold">Variant</span>
                    <select
                      className="min-h-11 w-full max-w-xs rounded-full border border-border bg-white px-4"
                      value={line.variantId}
                      onChange={(e) => {
                        const r = changeVariant(line.id, e.target.value);
                        if (!r.ok) {
                          push({
                            title: "Variant not updated",
                            description: r.message,
                            tone: "error",
                          });
                        }
                      }}
                    >
                      {line.variantOptions.map((opt) => (
                        <option
                          key={opt.id}
                          value={opt.id}
                          disabled={opt.availability === "out_of_stock"}
                        >
                          {opt.label}
                          {opt.availability === "out_of_stock" ? " (out of stock)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                <div className="flex flex-wrap items-center gap-3">
                  <QuantitySelector
                    value={line.quantity}
                    onChange={(q) => {
                      const r = updateQuantity(line.id, q);
                      if (!r.ok) {
                        push({
                          title: "Quantity not updated",
                          description: r.message,
                          tone: "error",
                        });
                      }
                    }}
                    disabled={line.issues.includes("unavailable")}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => saveForLater(line.id)}
                  >
                    Save for later
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeFromCart(line.id)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {savedLines.length ? (
          <SavedSection
            savedLines={savedLines}
            onMove={(id) => {
              const r = moveSavedToCart(id);
              if (!r.ok) push({ title: "Couldn’t move item", description: r.message, tone: "error" });
            }}
            onRemove={removeSaved}
          />
        ) : null}
      </div>

      <aside className="space-y-4 lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
        <form
          className="rounded-2xl border border-border bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const result = validateCouponCode(couponInput, snapshot.subtotal.amount);
            if (result.status === "invalid") {
              setCouponCode(undefined);
              push({
                title: "Coupon invalid",
                description: result.message,
                tone: "error",
              });
              return;
            }
            if (result.status === "applied") {
              setCouponCode(result.code);
              push({
                title: "Coupon applied",
                description: result.label,
                tone: "success",
              });
            }
          }}
        >
          <label className="text-[length:var(--text-label-md)] font-semibold" htmlFor="coupon">
            Coupon
          </label>
          <div className="mt-2 flex gap-2">
            <Input
              id="coupon"
              name="coupon"
              autoComplete="off"
              placeholder="WELCOME100"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
            />
            <Button type="submit" variant="outline">
              Apply
            </Button>
          </div>
          <p className="mt-2 text-[length:var(--text-label-sm)] text-outline">
            Fixture codes: WELCOME100, SAVE10
          </p>
        </form>

        <OrderSummary lines={summaryLines} title="Bag summary" />

        <Link
          href={
            snapshot.checkoutAllowed
              ? couponCode
                ? `/checkout?coupon=${encodeURIComponent(couponCode)}`
                : "/checkout"
              : "/cart"
          }
          aria-disabled={!snapshot.checkoutAllowed}
          className={cn(
            buttonVariants({ variant: "primary", size: "lg", fullWidth: true }),
            !snapshot.checkoutAllowed && "pointer-events-none opacity-50",
          )}
        >
          Checkout
        </Link>
        {!snapshot.checkoutAllowed ? (
          <p className="text-[length:var(--text-label-md)] text-error">
            Resolve unavailable items before checkout.
          </p>
        ) : null}

        <Link
          href="/shop"
          className="block text-center text-[length:var(--text-label-md)] font-semibold text-ai-violet"
        >
          Continue shopping
        </Link>
        <AIEntryPoint href="/ai" label="Ask AI about your bag" />
      </aside>
    </div>
  );
}

function SavedSection({
  savedLines,
  onMove,
  onRemove,
}: {
  savedLines: import("@/types/commerce-session").CartLine[];
  onMove: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const snapshot = buildCartSnapshot(savedLines);
  return (
    <section className="space-y-3">
      <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Saved for later</h2>
      <ul className="space-y-3">
        {snapshot.lines.map((line) => (
          <li
            key={line.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-3"
          >
            <div>
              <p className="font-semibold">{line.title}</p>
              <p className="text-[length:var(--text-label-md)] text-gray">
                {line.variantLabel} · Qty {line.quantity}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => onMove(line.id)}>
                Move to bag
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onRemove(line.id)}>
                Remove
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
