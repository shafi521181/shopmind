"use client";

import { usePathname } from "next/navigation";
import { ShoppingBag } from "@/components/icons";
import { useCartDrawer } from "@/providers/CartDrawerProvider";
import { useCommerce } from "@/providers/CommerceProvider";
import { useShell } from "@/providers/ShellProvider";
import { cn } from "@/lib/cn";

function formatTabMoney(amount: number | null | undefined) {
  const value = amount ?? 0;
  return `৳${value.toFixed(2)}`;
}

export function FloatingCartTab() {
  const pathname = usePathname();
  const { isOpen, openCart } = useCartDrawer();
  const { counts } = useShell();
  const { hydrated } = useCommerce();
  const count = hydrated ? (counts.cartItemCount ?? 0) : 0;
  const subtotal = hydrated ? counts.cartSubtotalAmount : null;

  if (isOpen) return null;
  if (pathname?.startsWith("/checkout")) return null;

  const itemLabel = `${count} item${count === 1 ? "" : "(s)"}`;
  const moneyLabel = formatTabMoney(subtotal);

  return (
    <button
      type="button"
      onClick={openCart}
      // Accessible name must include visible text (axe label-content-name-mismatch).
      aria-label={`${itemLabel}, ${moneyLabel}`}
      suppressHydrationWarning
      className={cn(
        "fixed right-0 bottom-28 z-30 flex w-[5.75rem] flex-col items-center gap-2 rounded-l-xl bg-primary px-2.5 py-3 text-white shadow-[var(--shadow-md)] transition hover:brightness-110",
      )}
    >
      <span className="inline-flex items-center gap-1 text-[length:var(--text-label-sm)] font-semibold leading-tight">
        <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
        <span suppressHydrationWarning>{itemLabel}</span>
      </span>
      <span
        className="w-full rounded-md bg-white px-1.5 py-1 text-center text-[length:var(--text-label-md)] font-bold text-primary"
        suppressHydrationWarning
      >
        {moneyLabel}
      </span>
    </button>
  );
}
