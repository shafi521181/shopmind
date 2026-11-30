"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import type { Brand, Product } from "@/types/catalog";
import { useCommerce } from "@/providers/CommerceProvider";
import { CompareTable } from "./CompareTable";
import { CompareAiPanel } from "./CompareAiPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { COMPARE_LIMIT } from "@/config/commerce";

export function ComparePageClient({
  initialProducts,
  brands,
  requestedIds,
}: {
  initialProducts: Product[];
  brands: Brand[];
  requestedIds: string[];
}) {
  const { seedCompare } = useCommerce();

  useEffect(() => {
    if (requestedIds.length) seedCompare(requestedIds);
  }, [requestedIds, seedCompare]);

  const products = useMemo(() => {
    if (initialProducts.length) return initialProducts;
    return [];
  }, [initialProducts]);

  if (products.length === 0) {
    return (
      <EmptyState
        title="Nothing to compare yet"
        description={`Add up to ${COMPARE_LIMIT} products from Shop or PDP, then open comparison.`}
        action={
          <Link href="/shop" className="font-semibold text-ai-violet underline">
            Browse shop
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <header className="max-w-2xl space-y-2">
        <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
          Comparison
        </p>
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)] text-charcoal">
          Side-by-side product comparison
        </h1>
        <p className="text-[length:var(--text-body-md)] text-gray">
          Columns use catalog attributes only. Missing specs show as “—” — never invented.
        </p>
      </header>

      <CompareAiPanel products={products} />
      <CompareTable products={products} brands={brands} />
    </div>
  );
}
