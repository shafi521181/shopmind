"use client";

import { AiProductCard } from "./AiProductCard";
import type { ConciergeComparison, ConciergeProduct } from "./types";

export function AiProductRecommendations({
  products,
  comparison,
  pending,
  onAdd,
  onCompare,
}: {
  products: ConciergeProduct[];
  comparison?: ConciergeComparison | null;
  pending?: boolean;
  onAdd: (variantId: number) => Promise<void> | void;
  onCompare?: (productIds: number[]) => void;
}) {
  if (products.length === 0 && !comparison) return null;
  return (
    <div className="flex flex-col gap-space-sm">
      {products.map((product) => (
        <AiProductCard key={product.id} product={product} pending={pending} onAdd={onAdd} />
      ))}
      {products.length >= 2 && onCompare ? (
        <button
          type="button"
          disabled={pending}
          className="flex items-center gap-1 self-start font-label-sm text-label-sm text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          onClick={() => onCompare(products.map((product) => product.id))}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden>compare_arrows</span>
          Compare these products
        </button>
      ) : null}
      {comparison ? (
        <div className="rounded-lg bg-surface-container-lowest p-space-sm">
          <p className="font-label-sm text-label-sm text-on-surface">{comparison.disclaimer}</p>
          {comparison.rows.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-1">
              {comparison.rows.map((row) => (
                <li key={row.attribute} className="font-label-sm text-[12px] text-on-surface">
                  <span className="font-semibold">{row.attribute}: </span>
                  {row.values.join(" · ")}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
