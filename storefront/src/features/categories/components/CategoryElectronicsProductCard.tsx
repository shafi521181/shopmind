"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/format-money";
import { availabilityTone } from "@/features/catalog/lib/design-card-mappers";
import { useWishlist } from "@/providers/WishlistProvider";
import type { CategoryElectronicsProduct } from "@/data/fixtures/category-electronics";

function Ms({
  name,
  className = "",
  style,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={`material-symbols-outlined ${className}`} style={style} aria-hidden data-ms={name} />
  );
}

function badgeClass(tone?: CategoryElectronicsProduct["badgeTone"]): string {
  switch (tone) {
    case "inverse":
      return "bg-inverse-surface text-inverse-on-surface";
    case "primary-fixed":
      return "bg-primary-fixed text-on-primary-fixed";
    case "surface":
      return "bg-surface-container text-on-surface";
    default:
      return "bg-surface-container-highest text-on-surface";
  }
}

export function CategoryElectronicsProductCard({
  product,
}: {
  product: CategoryElectronicsProduct;
}) {
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(product.id);
  return (
    <div className="group flex flex-col rounded-xl bg-surface-container-lowest p-space-sm shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="relative mb-3 aspect-[4/5] w-full overflow-hidden rounded-lg bg-surface-container">
        {product.badge ? (
          <span
            className={`absolute top-2 left-2 z-10 rounded-full px-2 py-0.5 font-label-sm text-label-sm uppercase tracking-wider ${badgeClass(product.badgeTone)}`}
          >
            {product.badge}
          </span>
        ) : null}
        <Image
          src={product.imageUrl}
          alt={product.imageAlt}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
        />
        <button
          type="button"
          aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
          aria-pressed={saved}
          onClick={() => toggle(product.id)}
          className={`absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest/80 backdrop-blur transition-colors hover:text-error ${
            saved ? "text-error" : "text-on-surface"
          }`}
        >
          <Ms
            name="favorite"
            className="text-[18px]"
            style={saved ? { fontVariationSettings: "'FILL' 1" } : undefined}
          />
        </button>
      </div>
      {product.rating != null ? (
        <div className="mb-1 flex items-center gap-1 font-label-sm text-label-sm text-secondary">
          <Ms
            name="star"
            className="text-[14px] text-secondary"
            style={{ fontVariationSettings: "'FILL' 1" }}
          />
          <span className="font-semibold text-on-surface">{product.rating.toFixed(1)}</span>
          {product.reviewCount != null ? (
            <span className="text-on-surface-variant">({product.reviewCount})</span>
          ) : null}
        </div>
      ) : null}
      <Link href={`/products/${product.slug}`}>
        <h3 className="line-clamp-1 font-label-lg text-label-lg font-semibold text-on-surface transition-colors group-hover:text-primary">
          {product.title}
        </h3>
      </Link>
      {product.subtitle ? (
        <p className="truncate font-body-md text-body-md text-on-surface-variant">
          {product.subtitle}
        </p>
      ) : null}
      {product.availabilityLabel ? (
        <p className={`font-label-sm text-label-sm ${availabilityTone(product.availability)}`}>
          {product.availabilityLabel}
        </p>
      ) : null}
      <div className="mt-auto flex items-center justify-between pt-3">
        <div>
          <span className="font-price-display text-price-display text-on-surface">
            {formatMoney({ amount: product.price })}
          </span>
          {product.compareAtPrice ? (
            <span className="ml-1.5 font-label-sm text-label-sm text-on-surface-variant line-through">
              {formatMoney({ amount: product.compareAtPrice })}
            </span>
          ) : null}
        </div>
        <Link
          href={`/products/${product.slug}`}
          aria-label={`View options for ${product.title}`}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-inverse-surface text-inverse-on-surface transition-colors hover:bg-primary-container"
        >
          <Ms name="add" className="text-[18px]" />
        </Link>
      </div>
    </div>
  );
}
