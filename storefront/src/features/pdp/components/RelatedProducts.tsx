"use client";

import type { Brand, Product } from "@/types/catalog";
import { ProductCard } from "@/components/commerce/ProductCard";
import { productToCardModel } from "@/lib/product-mapper";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useWishlist } from "@/providers/WishlistProvider";
import { useToast } from "@/components/ui/Toast";

/** Single recommendation strip — avoid duplicate carousels on PDP. */
export function RelatedProducts({
  products,
  brands,
}: {
  products: Product[];
  brands: Brand[];
}) {
  const { toggleCompare, isCompared } = useCommerce();
  const { canQuickAdd, addToBag } = useBagActions();
  const { isSaved, toggle } = useWishlist();
  const { push } = useToast();

  if (!products.length) return null;

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-[length:var(--text-headline-sm)] font-semibold text-charcoal">
          You may also like
        </h2>
        <p className="mt-1 text-[length:var(--text-body-md)] text-gray">
          One recommendation set from the same category / related IDs.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => {
          const brand = brands.find((b) => b.id === product.brandId);
          const card = productToCardModel(product);
          if (brand) card.brand = brand.name;
          const primary =
            product.variants.find((v) => v.availability !== "out_of_stock") ??
            product.variants[0];
          const cartReady =
            Boolean(primary) && canQuickAdd(product.id, primary!.id, primary!.availability);
          return (
            <ProductCard
              key={product.id}
              product={card}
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
              onAddToCart={
                cartReady && primary
                  ? () => {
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
                    }
                  : undefined
              }
            />
          );
        })}
      </div>
    </section>
  );
}
