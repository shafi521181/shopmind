"use client";

import type { Brand, Product } from "@/types/catalog";
import { ProductCard } from "@/components/commerce/ProductCard";
import { productToCardModel } from "@/lib/product-mapper";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useWishlist } from "@/providers/WishlistProvider";
import { useToast } from "@/components/ui/Toast";

export function ProductGrid({
  products,
  brands,
  loading = false,
  appearance = "default",
  columns = "default",
}: {
  products: readonly Product[];
  brands: Brand[];
  loading?: boolean;
  appearance?: "default" | "atelier";
  columns?: "default" | "dense";
}) {
  const { toggleCompare, isCompared } = useCommerce();
  const { canQuickAdd, addToBag } = useBagActions();
  const { isSaved, toggle } = useWishlist();
  const { push } = useToast();

  const gridClass =
    columns === "dense"
      ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      : "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

  if (loading) {
    return (
      <div className={gridClass} aria-busy="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-96 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products match"
        description="Try clearing filters or adjusting your search. We won’t invent results."
      />
    );
  }

  return (
    <div className={gridClass}>
      {products.map((product) => {
        const brand = brands.find((b) => b.id === product.brandId);
        const card = productToCardModel(product);
        if (brand) card.brand = brand.name;
        const primary =
          product.variants.find((v) => v.availability !== "out_of_stock") ??
          product.variants[0];
        const cartReady = Boolean(primary) && canQuickAdd(product.id, primary!.id, primary!.availability);
        return (
          <ProductCard
            key={product.id}
            product={card}
            appearance={appearance}
            purchaseHref={cartReady ? undefined : `/products/${product.slug}`}
            wishlistActive={isSaved(product.id)}
            compareActive={isCompared(product.id)}
            onWishlistToggle={() => toggle(product.id)}
            onCompareToggle={() => {
              const result = toggleCompare(product.id);
              if (!result.ok) {
                push({
                  title: "Compare limit reached",
                  description: result.message,
                  tone: "error",
                });
              }
            }}
            onAddToCart={() => {
              if (!primary) {
                push({
                  title: "Missing variant",
                  description: "This product has no purchasable variant.",
                  tone: "error",
                });
                return;
              }
              void addToBag({
                productId: product.id,
                variantId: primary.id,
                quantity: 1,
              }).then((result) => {
                if (!result.ok) {
                  push({
                    title: "Couldn’t add to bag",
                    description: result.message,
                    tone: "error",
                  });
                  return;
                }
                push({
                  title: "Added to bag",
                  description: product.title,
                  tone: "success",
                });
              });
            }}
          />
        );
      })}
    </div>
  );
}
