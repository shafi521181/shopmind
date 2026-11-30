"use client";

import type { ProductCardModel } from "@/types/commerce";
import { ProductCard } from "@/components/commerce/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";

export function CmsProductCards({
  products,
  layout = "grid",
  emptyTitle = "No products available",
  emptyDescription = "Catalog data is loaded from the commerce API. Empty rails stay empty.",
}: {
  products: ProductCardModel[];
  layout?: "grid" | "carousel";
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (products.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div
      className={cn(
        layout === "carousel"
          ? "flex gap-4 overflow-x-auto pb-2 [scrollbar-width:thin]"
          : "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4",
      )}
    >
      {products.map((product) => (
        <div
          key={product.id}
          className={layout === "carousel" ? "w-[240px] shrink-0 sm:w-[260px]" : undefined}
        >
          <ProductCard
            product={product}
            showActions={false}
          />
        </div>
      ))}
    </div>
  );
}
