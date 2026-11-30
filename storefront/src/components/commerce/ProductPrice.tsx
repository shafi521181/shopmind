"use client";

import { formatMoney } from "@/lib/format-money";
import { cn } from "@/lib/cn";
import type { Money } from "@/types/commerce";
import { useCurrency } from "@/providers/CurrencyProvider";

export function ProductPrice({
  price,
  compareAtPrice,
  className,
  size = "md",
}: {
  price: Money;
  compareAtPrice?: Money;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { displayMoney, currency } = useCurrency();
  const shown = displayMoney(price.amount, price.currency || "BDT");
  const compare = compareAtPrice
    ? displayMoney(compareAtPrice.amount, compareAtPrice.currency || "BDT")
    : null;
  const hasCompare = compare && compare.amount > shown.amount;

  return (
    <div
      className={cn(
        "flex flex-wrap items-baseline gap-2",
        size === "lg" && "typo-price",
        size === "md" && "text-[length:var(--text-price)] font-bold",
        size === "sm" && "text-[length:var(--text-label-lg)] font-bold",
        className,
      )}
    >
      <span className="text-charcoal">
        {formatMoney({
          amount: shown.amount,
          currency: shown.currency,
          estimated: shown.estimated,
        })}
      </span>
      {hasCompare && compare ? (
        <span className="text-[length:var(--text-body-md)] font-normal text-outline line-through">
          {formatMoney({
            amount: compare.amount,
            currency: compare.currency,
            estimated: compare.estimated,
          })}
        </span>
      ) : null}
      {shown.estimated && currency !== "BDT" ? (
        <span className="w-full text-[length:var(--text-label-sm)] font-normal text-outline">
          Est. · checkout in ৳
          {formatMoney({ amount: shown.settlementAmount, currency: "BDT" }).replace(/^৳/, "")}
        </span>
      ) : null}
    </div>
  );
}
