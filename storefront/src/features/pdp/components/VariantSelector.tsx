"use client";

import { cn } from "@/lib/cn";
import type { ProductVariant } from "@/types/catalog";

export function VariantSelector({
  variants,
  value,
  onChange,
}: {
  variants: ProductVariant[];
  value: string | null;
  onChange: (variantId: string) => void;
}) {
  if (variants.length <= 1) {
    const only = variants[0];
    if (!only) return null;
    return (
      <p className="text-[length:var(--text-label-md)] text-gray">
        SKU: <span className="font-semibold text-charcoal">{only.sku}</span>
      </p>
    );
  }

  return (
    <fieldset>
      <legend className="mb-2 text-[length:var(--text-label-md)] font-semibold text-charcoal">
        Options
      </legend>
      <div className="flex flex-wrap gap-2" role="listbox" aria-label="Product variants">
        {variants.map((variant) => {
          const selected = variant.id === value;
          const unavailable = variant.availability === "out_of_stock";
          return (
            <button
              key={variant.id}
              type="button"
              role="option"
              aria-selected={selected}
              aria-disabled={unavailable}
              disabled={unavailable}
              className={cn(
                "min-h-11 rounded-full border px-4 text-[length:var(--text-label-md)] font-semibold transition",
                selected
                  ? "border-ai-violet bg-soft-violet text-ai-violet"
                  : "border-border bg-white text-charcoal hover:border-ai-violet/40",
                unavailable && "cursor-not-allowed opacity-40 line-through",
              )}
              onClick={() => onChange(variant.id)}
            >
              {variant.label}
            </button>
          );
        })}
      </div>
      {value ? (
        <p className="mt-2 text-[length:var(--text-label-sm)] text-outline">
          SKU: {variants.find((v) => v.id === value)?.sku}
        </p>
      ) : (
        <p className="mt-2 text-[length:var(--text-label-sm)] text-error" role="status">
          Select a variant to continue.
        </p>
      )}
    </fieldset>
  );
}
