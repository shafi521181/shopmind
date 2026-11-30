"use client";

import type { AiRecommendation } from "@/types/ai";
import { AIRecommendationCard } from "@/components/ai/AIRecommendationCard";
import { productToCardModel } from "@/lib/product-mapper";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useToast } from "@/components/ui/Toast";
import { fixtureBrands } from "@/data/fixtures/catalog";

export function ChatRecommendationList({
  items,
}: {
  items: AiRecommendation[];
}) {
  const { toggleCompare, isCompared } = useCommerce();
  const { addToBag } = useBagActions();
  const { push } = useToast();

  if (!items.length) return null;

  return (
    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((item) => {
        const product = item.product;
        if (!product) return null;
        const brand = fixtureBrands.find((b) => b.id === product.brandId);
        const card = productToCardModel(product);
        if (brand) card.brand = brand.name;
        const primary =
          product.variants.find((v) => v.availability !== "out_of_stock") ??
          product.variants[0];

        return (
          <AIRecommendationCard
            key={item.productId}
            product={card}
            rationale={item.rationale}
            compareActive={isCompared(product.id)}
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
                  description: "No purchasable variant.",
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
