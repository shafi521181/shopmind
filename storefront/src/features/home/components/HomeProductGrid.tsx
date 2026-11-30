"use client";

import type { ProductCardModel } from "@/types/commerce";
import { ProductCard } from "@/components/commerce/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useWishlist } from "@/providers/WishlistProvider";
import { useToast } from "@/components/ui/Toast";

export function HomeProductGrid({
  products,
  emptyTitle = "No featured products",
}: {
  products: ProductCardModel[];
  emptyTitle?: string;
}) {
  const { toggleCompare, isCompared } = useCommerce();
  const { canQuickAdd, addToBag } = useBagActions();
  const { isSaved, toggle } = useWishlist();
  const { push } = useToast();

  if (products.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description="Collections stay empty rather than inventing catalog data."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {products.map((product) => {
        const variantId = product.defaultVariantId;
        const cartReady = canQuickAdd(product.id, variantId, product.availability);

        return (
          <ProductCard
            key={product.id}
            product={product}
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
            purchaseHref={cartReady ? undefined : `/products/${product.slug}`}
            onAddToCart={
              cartReady && variantId
                ? () => {
                    void addToBag({
                      productId: product.id,
                      variantId,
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
                  }
                : undefined
            }
            showActions
          />
        );
      })}
    </div>
  );
}
