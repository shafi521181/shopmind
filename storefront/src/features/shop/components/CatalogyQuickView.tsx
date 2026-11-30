"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, X } from "@/components/icons";
import { availabilityTone } from "@/features/catalog/lib/design-card-mappers";
import { formatMoney } from "@/lib/format-money";
import { useWishlist } from "@/providers/WishlistProvider";
import type { ShopCatalogyProduct } from "@/data/fixtures/shop-catalogy";

type Props = {
  product: ShopCatalogyProduct | null;
  open: boolean;
  onClose: () => void;
};

export function CatalogyQuickView({ product, open, onClose }: Props) {
  const { isSaved, toggle } = useWishlist();
  if (!open || !product) return null;
  const saved = isSaved(product.id);

  const discountBadge = product.badges?.find((b) => b.includes("OFF"));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick view"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-surface-container-lowest p-space-lg shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors hover:bg-surface-container"
        >
          <X className="h-5 w-5" strokeWidth={1.6} />
        </button>
        <div className="grid grid-cols-1 gap-space-lg md:grid-cols-2">
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-container-low">
            <Image
              src={product.imageUrl}
              alt={product.imageAlt}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </div>
          <div className="flex flex-col justify-between space-y-space-md">
            <div className="space-y-space-xs">
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-wider text-primary">
                {product.brand}
              </span>
              <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                {product.title}
              </h3>
              <div className="flex items-center gap-2">
                <span className="font-price-display text-price-display font-bold text-on-surface">
                  {formatMoney({ amount: product.price })}
                </span>
                {product.compareAtPrice ? (
                  <span className="font-body-md text-body-md text-on-surface-variant line-through">
                    {formatMoney({ amount: product.compareAtPrice })}
                  </span>
                ) : null}
                {discountBadge ? (
                  <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label-sm text-label-sm font-bold text-on-secondary-container">
                    {discountBadge}
                  </span>
                ) : null}
              </div>
              {product.availabilityLabel ? (
                <p className={`font-label-md text-label-md ${availabilityTone(product.availability)}`}>
                  {product.availabilityLabel}
                </p>
              ) : null}
              <p className="pt-2 font-body-md text-body-md text-on-surface-variant">
                Open the product page to choose options and see full details,
                specifications, and catalog attributes.
              </p>
            </div>
            {product.colors && product.colors.length > 0 ? (
              <div className="space-y-space-sm">
                <span className="block font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-surface">
                  Finish
                </span>
                <div className="flex items-center gap-2">
                  {product.colors.map((color, index) => (
                    <button
                      key={color}
                      type="button"
                      className={`h-8 w-8 rounded-full ${
                        index === 0 ? "ring-2 ring-primary ring-offset-2" : ""
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Color ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            ) : null}
            <div className="flex items-center gap-space-sm pt-space-xs">
              <Link
                href={`/products/${product.slug}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-3 font-label-lg text-label-lg font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container"
              >
                <ShoppingBag className="h-5 w-5" strokeWidth={1.6} aria-hidden />
                <span>View Options — {formatMoney({ amount: product.price })}</span>
              </Link>
              <button
                type="button"
                aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
                aria-pressed={saved}
                onClick={() => toggle(product.id)}
                className={`flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-low shadow-sm transition-colors hover:bg-surface-container ${
                  saved ? "text-primary" : "text-on-surface"
                }`}
              >
                <Heart className={`h-[22px] w-[22px] ${saved ? "fill-current" : ""}`} strokeWidth={1.6} aria-hidden />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
