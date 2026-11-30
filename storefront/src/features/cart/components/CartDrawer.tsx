"use client";

import { useEffect, useMemo, useState, type HTMLAttributes } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingBag, Trash2, X } from "@/components/icons";
import { IconButton } from "@/components/ui/IconButton";
import { useCartDrawer } from "@/providers/CartDrawerProvider";
import { useCommerce } from "@/providers/CommerceProvider";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { useShell } from "@/providers/ShellProvider";
import { buildCartSnapshot, validateCouponCode } from "@/services/cart";
import { ApiError } from "@/lib/api-client";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

function formatCartMoney(amount: number) {
  return `৳${amount.toFixed(2)}`;
}

export function CartDrawer() {
  const { isOpen, closeCart } = useCartDrawer();
  const { counts } = useShell();
  const { cartLines, hydrated, updateQuantity, removeFromCart } = useCommerce();
  const liveCart = useLiveCart();
  const live = !checkoutFixturesEnabled();
  const { push } = useToast();
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState<string | undefined>();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Fixture cart pricing only when checkout fixtures are explicitly enabled (never in production).
  const snapshot = useMemo(
    () =>
      live
        ? {
            source: "api" as const,
            currency: "BDT",
            lines: [],
            unavailableLineIds: [] as string[],
            subtotal: { amount: 0, currency: "BDT" },
            discount: { amount: 0, currency: "BDT" },
            shippingEstimate: null,
            shippingEstimateNote: "",
            total: { amount: 0, currency: "BDT" },
            coupon: { status: "none" as const },
            warnings: [] as string[],
            checkoutAllowed: false,
          }
        : buildCartSnapshot(cartLines, { couponCode }),
    [live, cartLines, couponCode],
  );

  useEffect(() => {
    setSelectedIds((prev) => {
      const ids = snapshot.lines.map((l) => l.id);
      const kept = prev.filter((id) => ids.includes(id));
      if (kept.length === 0) return ids;
      const missing = ids.filter((id) => !kept.includes(id));
      return missing.length ? [...kept, ...missing] : kept;
    });
  }, [snapshot.lines]);

  const count = counts.cartItemCount ?? 0;
  const selectedLines = snapshot.lines.filter((l) => selectedIds.includes(l.id));
  const selectedSubtotal = selectedLines.reduce(
    (sum, line) => sum + line.unitPrice.amount * line.quantity,
    0,
  );

  function toggleSelected(lineId: string) {
    setSelectedIds((prev) =>
      prev.includes(lineId) ? prev.filter((id) => id !== lineId) : [...prev, lineId],
    );
  }

  function applyCoupon() {
    if (live) {
      void liveCart.applyCoupon(couponInput).then(
        () => push({ title: "Coupon applied", tone: "success" }),
        (err: unknown) =>
          push({
            title: "Coupon not applied",
            description: err instanceof ApiError ? err.message : "Enter a valid code.",
            tone: "error",
          }),
      );
      return;
    }
    const result = validateCouponCode(couponInput, selectedSubtotal || snapshot.subtotal.amount);
    if (result.status === "invalid" || result.status === "none") {
      push({
        title: "Coupon not applied",
        description:
          result.status === "invalid" ? result.message : "Enter a valid code.",
        tone: "error",
      });
      setCouponCode(undefined);
      return;
    }
    setCouponCode(result.code);
    push({ title: "Coupon applied", tone: "success" });
  }

  function changeQty(lineId: string, next: number) {
    const r = updateQuantity(lineId, Math.max(1, next));
    if (!r.ok) {
      push({
        title: "Couldn’t update quantity",
        description: r.message,
        tone: "error",
      });
    }
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 transition",
        isOpen ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!isOpen}
      // Prevent focus into closed drawer (axe aria-hidden-focus).
      {...(!isOpen ? ({ inert: true } as HTMLAttributes<HTMLDivElement>) : {})}
    >
      <button
        type="button"
        tabIndex={isOpen ? 0 : -1}
        className={cn(
          "absolute inset-0 bg-inverse/45 transition-opacity",
          isOpen ? "opacity-100" : "opacity-0",
        )}
        aria-label="Close bag"
        onClick={closeCart}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-[var(--shadow-md)] transition-transform duration-300 ease-out",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <header className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <div className="inline-flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden />
            <span className="text-[length:var(--text-label-lg)] font-semibold text-charcoal">
              {count} item{count === 1 ? "" : "(s)"}
            </span>
          </div>
          <IconButton label="Close bag" size="sm" onClick={closeCart}>
            <X className="h-5 w-5" strokeWidth={1.6} />
          </IconButton>
        </header>

        <div className="flex-1 overflow-y-auto px-3 py-4 sm:px-4">
          {!hydrated || (live && liveCart.status === "loading") ? (
            <p className="text-[length:var(--text-body-md)] text-muted">Loading bag…</p>
          ) : (live ? (liveCart.cart?.items ?? []).length === 0 : snapshot.lines.length === 0) ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-5 text-center">
              <Image
                src="/illustrations/empty-bag.svg"
                alt=""
                width={220}
                height={190}
                className="h-auto w-[min(100%,220px)]"
                priority
              />
              <p className="max-w-xs text-[length:var(--text-headline-sm)] font-semibold text-charcoal">
                Your shopping bag is empty. Start shopping.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-[length:var(--text-label-lg)] font-semibold text-white transition hover:brightness-110"
              >
                Start shopping
              </Link>
            </div>
          ) : live ? (
            <ul className="divide-y divide-border/70">
              {(liveCart.cart?.items ?? []).map((item) => (
                <li key={item.id} className="flex items-start gap-2.5 py-4 first:pt-1">
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[length:var(--text-body-md)] font-medium text-charcoal">
                      {item.product_name || item.name}
                    </p>
                    <p className="mt-1 text-[length:var(--text-label-md)] text-muted">
                      {item.name} · QTY {item.quantity}
                      {item.sku ? ` · ${item.sku}` : ""}
                    </p>
                  </div>
                  <span className="text-[length:var(--text-label-lg)] font-semibold text-primary">
                    {formatCartMoney(item.line_total_amount_minor / 100)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-border/70">
              {snapshot.lines.map((line) => {
                const selected = selectedIds.includes(line.id);
                const lineTotal = line.unitPrice.amount * line.quantity;
                return (
                  <li key={line.id} className="flex items-start gap-2.5 py-4 first:pt-1">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      aria-label={`Select ${line.title}`}
                      onClick={() => toggleSelected(line.id)}
                      className={cn(
                        "mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition",
                        selected
                          ? "border-primary bg-primary text-white"
                          : "border-outline/50 bg-white",
                      )}
                    >
                      {selected ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> : null}
                    </button>

                    <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-md bg-surface-low">
                      <Image
                        src={line.imageUrl}
                        alt={line.imageAlt}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${line.slug}`}
                        onClick={closeCart}
                        className="line-clamp-2 text-[length:var(--text-body-md)] font-medium text-charcoal hover:text-primary"
                      >
                        {line.title}
                      </Link>

                      <div className="mt-2 inline-flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={line.quantity <= 1}
                          onClick={() => changeQty(line.id, line.quantity - 1)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-[3px] bg-primary text-sm font-bold leading-none text-white disabled:opacity-40"
                        >
                          −
                        </button>
                        <span className="min-w-[3.5rem] text-center text-[length:var(--text-label-md)] font-semibold tracking-wide text-charcoal">
                          QTY : {line.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => changeQty(line.id, line.quantity + 1)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-[3px] bg-primary text-sm font-bold leading-none text-white"
                        >
                          +
                        </button>
                      </div>

                      {line.variantLabel ? (
                        <p className="mt-1.5 text-[length:var(--text-label-md)] font-medium text-charcoal">
                          Color : {line.variantLabel}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-start gap-2 pt-0.5">
                      <span className="text-[length:var(--text-label-lg)] font-semibold text-primary">
                        {formatCartMoney(lineTotal)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${line.title}`}
                        onClick={() => removeFromCart(line.id)}
                        className="text-outline transition hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="border-t border-border bg-white p-4">
          <div className="mb-3 flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Have a code?"
              className="min-h-11 flex-1 rounded-lg border border-border bg-white px-3 text-[length:var(--text-body-md)] text-charcoal placeholder:text-outline/70 focus:border-primary/30 focus:outline-none focus:ring-2 focus:ring-primary/15"
              aria-label="Promo code"
            />
            <button
              type="button"
              onClick={applyCoupon}
              className="min-h-11 shrink-0 rounded-lg bg-outline/80 px-4 text-[length:var(--text-label-md)] font-bold text-white transition hover:bg-charcoal"
            >
              Apply
            </button>
          </div>

          {live && (liveCart.cart?.items?.length ?? 0) > 0 ? (
            <div className="mb-3 flex items-center justify-between text-[length:var(--text-label-md)]">
              <span className="text-muted">Subtotal</span>
              <span className="font-semibold text-primary">
                {formatCartMoney((liveCart.cart?.totals.subtotal_amount_minor ?? 0) / 100)}
              </span>
            </div>
          ) : snapshot.lines.length > 0 ? (
            <div className="mb-3 flex items-center justify-between text-[length:var(--text-label-md)]">
              <span className="text-muted">
                Subtotal ({selectedLines.length} selected)
              </span>
              <span className="font-semibold text-primary">
                {formatCartMoney(selectedSubtotal)}
              </span>
            </div>
          ) : null}

          <Link
            href={
              live
                ? (liveCart.cart?.items?.length ?? 0) > 0
                  ? "/cart"
                  : "/shop"
                : snapshot.lines.length && selectedLines.length > 0
                  ? "/checkout"
                  : "/shop"
            }
            onClick={closeCart}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary text-[length:var(--text-label-lg)] font-bold text-white transition hover:brightness-110"
          >
            {live
              ? (liveCart.cart?.items?.length ?? 0) > 0
                ? "View bag"
                : "Continue shopping"
              : snapshot.lines.length
              ? selectedLines.length
                ? "Checkout"
                : "Select items to checkout"
              : "Continue shopping"}
          </Link>
        </footer>
      </aside>
    </div>
  );
}
