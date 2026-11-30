"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, Heart, ShoppingBag, Star } from "@/components/icons";
import { formatMoney } from "@/lib/format-money";
import { availabilityTone } from "@/features/catalog/lib/design-card-mappers";
import { useWishlist } from "@/providers/WishlistProvider";
import type { ShopCatalogyProduct } from "@/data/fixtures/shop-catalogy";

function badgeClass(badge: string): string {
  if (badge.includes("OFF") || badge.includes("%")) {
    return "bg-secondary-container text-on-secondary-container font-bold";
  }
  if (badge === "Handcrafted Heritage") {
    return "bg-primary-fixed text-primary font-bold";
  }
  if (
    badge === "Danish Craft" ||
    badge === "Acoustic Icon" ||
    badge === "Made to Order"
  ) {
    return "bg-on-surface text-surface-container-lowest font-semibold";
  }
  return "bg-primary text-on-primary font-semibold";
}

function metaClass(meta?: string): string {
  if (!meta) return "text-on-surface-variant";
  if (meta === "Walnut Wood") return "text-secondary font-bold";
  if (meta === "Pure Extrait") return "text-secondary-container font-bold";
  if (meta === "Cold Pressed") return "text-primary font-bold";
  return "text-on-surface-variant font-medium";
}

type Props = {
  product: ShopCatalogyProduct;
  onQuickView: (product: ShopCatalogyProduct) => void;
  onSelect?: (product: ShopCatalogyProduct) => void;
};

export function CatalogyProductCard({ product, onQuickView, onSelect }: Props) {
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(product.id);
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm transition-all duration-300 hover:shadow-md">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-container-low">
        <Image
          src={product.imageUrl}
          alt={product.imageAlt}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
        />
        {product.badges && product.badges.length > 0 ? (
          <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
            {product.badges.map((badge) => (
              <span
                key={badge}
                className={`rounded-full px-2 py-0.5 font-label-sm text-label-sm shadow-sm ${badgeClass(badge)}`}
              >
                {badge}
              </span>
            ))}
          </div>
        ) : null}
        <button
          type="button"
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
          aria-pressed={saved}
          title={saved ? "Saved to Wishlist" : "Add to Wishlist"}
          onClick={() => toggle(product.id)}
          className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest/80 shadow-sm backdrop-blur transition-colors hover:text-primary ${
            saved ? "text-primary" : "text-on-surface"
          }`}
        >
          <Heart className={`h-[18px] w-[18px] ${saved ? "fill-current" : ""}`} strokeWidth={1.6} aria-hidden />
        </button>
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <Link
            href={`/products/${product.slug}`}
            aria-label={`View options for ${product.title}`}
            onClick={() => onSelect?.(product)}
            className="flex flex-1 items-center justify-center gap-1 rounded-full bg-on-surface py-2 font-label-md text-label-md font-semibold text-surface-container-lowest shadow-md transition-colors hover:bg-primary"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.6} aria-hidden />
            <span>View Options</span>
          </Link>
          <button
            type="button"
            aria-label={`Quick view ${product.title}`}
            title="Quick View"
            onClick={() => onQuickView(product)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-lowest text-on-surface shadow-md hover:bg-surface-container"
          >
            <Eye className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
          </button>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-space-xs p-space-md">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
            {product.brand}
          </span>
          <Link href={`/products/${product.slug}`} onClick={() => onSelect?.(product)}>
            <h3 className="line-clamp-2 font-body-lg text-body-lg font-semibold text-on-surface transition-colors group-hover:text-primary">
              {product.title}
            </h3>
          </Link>
          {product.rating != null ? (
            <div className="mt-1 flex items-center gap-1.5">
              <div className="flex items-center text-[#EAB308]">
                <Star
                  className="h-4 w-4 fill-current"
                  strokeWidth={1.6}
                />
                <span className="ml-0.5 font-label-md text-label-md font-bold text-on-surface">
                  {product.rating.toFixed(1)}
                </span>
              </div>
              {product.reviewCount != null ? (
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  ({product.reviewCount} reviews)
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex items-center justify-between pt-2">
          <div>
            <span className="font-price-display text-price-display font-bold text-on-surface">
              {formatMoney({ amount: product.price })}
            </span>
            {product.compareAtPrice ? (
              <span className="ml-1.5 font-body-md text-body-md text-on-surface-variant line-through">
                {formatMoney({ amount: product.compareAtPrice })}
              </span>
            ) : null}
          </div>
          {product.colors && product.colors.length > 0 ? (
            <div className="flex items-center gap-1">
              {product.colors.map((color) => (
                <span
                  key={color}
                  className="h-3 w-3 rounded-full shadow-sm"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          ) : product.availabilityLabel ? (
            <span className={`font-label-sm text-label-sm ${availabilityTone(product.availability)}`}>
              {product.availabilityLabel}
            </span>
          ) : product.metaLabel ? (
            <span className={`font-label-sm text-label-sm ${metaClass(product.metaLabel)}`}>
              {product.metaLabel}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
