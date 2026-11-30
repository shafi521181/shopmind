"use client";

import type { Brand, Category, Product } from "@/types/catalog";
import { ProductGallery } from "./ProductGallery";
import { PurchasePanel } from "./PurchasePanel";
import { ProductInfoSections } from "./ProductInfoSections";
import { RelatedProducts } from "./RelatedProducts";
import { AIExplanationPanel } from "@/components/ai/AIExplanationPanel";
import { AIEntryPoint } from "@/components/ai/AIEntryPoint";
import Link from "next/link";
import { useState } from "react";
import { RecentlyViewedTracker } from "./RecentlyViewedTracker";

export function ProductDetailView({
  product,
  brand,
  category,
  related,
  brands,
}: {
  product: Product;
  brand: Brand | null;
  category: Category | null;
  related: Product[];
  brands: Brand[];
}) {
  const media =
    product.gallery?.length
      ? product.gallery
      : [{ url: product.imageUrl, alt: product.imageAlt }];
  const [variantImageUrl, setVariantImageUrl] = useState<string | undefined>(undefined);

  return (
    <div className="space-y-12 pb-8">
      <RecentlyViewedTracker productId={product.id} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-6">
          <ProductGallery media={media} productTitle={product.title} focusUrl={variantImageUrl} />
        </div>
        <div className="lg:col-span-6">
          {category ? (
            <p className="mb-2 text-[length:var(--text-label-sm)] text-outline">
              {category.title}
            </p>
          ) : null}
          <PurchasePanel
            product={product}
            brand={brand}
            onVariantChange={(v) => setVariantImageUrl(v?.imageUrl)}
          />
        </div>
      </div>

      <div className="space-y-3">
        <AIExplanationPanel
          title="ShopMind Concierge"
          explanation="Ask about fit, comparisons, or catalog attributes for this product. Assistance is not a verified warranty or stock proof — confirm facts on this page."
        />
        <div className="flex flex-wrap gap-2">
          <AIEntryPoint
            href={`/ai?context=product&slug=${encodeURIComponent(product.slug)}`}
            label="Ask a product question"
          />
          <Link
            href={`/compare?ids=${encodeURIComponent(product.id)}`}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 text-[length:var(--text-label-md)] font-semibold text-charcoal"
          >
            Start comparison
          </Link>
        </div>
      </div>

      <ProductInfoSections product={product} />
      <RelatedProducts products={related} brands={brands} />
    </div>
  );
}
