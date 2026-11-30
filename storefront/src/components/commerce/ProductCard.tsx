import Link from "next/link";
import { cn } from "@/lib/cn";
import type { ProductCardModel } from "@/types/commerce";
import { ProductImage } from "./ProductImage";
import { ProductPrice } from "./ProductPrice";
import { ProductBadge } from "./ProductBadge";
import { ProductRating } from "./ProductRating";
import { ProductAvailability } from "./ProductAvailability";
import { WishlistButton } from "./WishlistButton";
import { CompareButton } from "./CompareButton";
import { AddToCartButton } from "./AddToCartButton";

export type ProductCardProps = {
  product: ProductCardModel;
  href?: string;
  className?: string;
  wishlistActive?: boolean;
  compareActive?: boolean;
  onWishlistToggle?: () => void;
  onCompareToggle?: () => void;
  onAddToCart?: () => void;
  /** When set, the bag action links here instead (the cart cannot hold this product yet). */
  purchaseHref?: string;
  showActions?: boolean;
  /** atelier = Design Catalogy-style card chrome for /shop */
  appearance?: "default" | "atelier";
};

/** Presentational product card — wire handlers/API in later phases. */
export function ProductCard({
  product,
  href,
  className,
  wishlistActive,
  compareActive,
  onWishlistToggle,
  onCompareToggle,
  onAddToCart,
  purchaseHref,
  showActions = true,
  appearance = "default",
}: ProductCardProps) {
  const productHref = href ?? `/products/${product.slug}`;
  const atelier = appearance === "atelier";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl bg-white shadow-[var(--shadow-soft)] transition-shadow duration-300 hover:shadow-[var(--shadow-md)]",
        className,
      )}
    >
      <div className="relative">
        <Link
          href={productHref}
          className="block focus-visible:shadow-[var(--focus-ring)]"
        >
          <ProductImage
            src={product.imageUrl}
            alt={product.imageAlt}
            className={cn(atelier && "rounded-none")}
          />
        </Link>
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {product.badges?.map((badge) => (
            <ProductBadge key={badge} label={badge} />
          ))}
        </div>
        <div className="absolute right-2.5 top-2.5">
          <WishlistButton active={wishlistActive} onToggle={onWishlistToggle} />
        </div>
        {atelier && showActions ? (
          <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            {purchaseHref ? (
              <Link
                href={purchaseHref}
                className="flex flex-1 items-center justify-center gap-1 rounded-full bg-inverse py-2 text-[length:var(--text-label-md)] font-semibold text-white shadow-[var(--shadow-md)] transition hover:bg-primary"
              >
                View Options
              </Link>
            ) : (
              <button
                type="button"
                disabled={product.availability === "out_of_stock"}
                onClick={onAddToCart}
                className="flex flex-1 items-center justify-center gap-1 rounded-full bg-inverse py-2 text-[length:var(--text-label-md)] font-semibold text-white shadow-[var(--shadow-md)] transition hover:bg-primary disabled:opacity-50"
              >
                Quick Add
              </button>
            )}
            <Link
              href={productHref}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-charcoal shadow-[var(--shadow-md)] transition hover:bg-surface-low"
              aria-label={`View ${product.title}`}
            >
              →
            </Link>
          </div>
        ) : null}
      </div>

      <div className={cn("flex flex-1 flex-col gap-2", atelier ? "p-4" : "p-4")}>
        {product.brand ? (
          <p className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wider text-muted">
            {product.brand}
          </p>
        ) : null}
        <h3
          className={cn(
            "font-semibold leading-snug text-charcoal transition group-hover:text-primary",
            atelier
              ? "line-clamp-2 text-[length:var(--text-body-lg)]"
              : "text-[length:var(--text-label-lg)]",
          )}
        >
          <Link href={productHref}>{product.title}</Link>
        </h3>
        {typeof product.rating === "number" ? (
          <ProductRating rating={product.rating} reviewCount={product.reviewCount} />
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <ProductPrice price={product.price} compareAtPrice={product.compareAtPrice} />
          {!atelier ? (
            <ProductAvailability
              status={product.availability}
              label={product.availabilityLabel}
            />
          ) : (
            <ProductAvailability
              status={product.availability}
              label={product.availabilityLabel}
            />
          )}
        </div>
        {showActions && !atelier ? (
          <div className="mt-2 flex flex-col gap-2 pt-2">
            {purchaseHref ? (
              <Link
                href={purchaseHref}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-5 text-[length:var(--text-label-lg)] font-semibold text-white transition hover:opacity-90 focus-visible:shadow-[var(--focus-ring)]"
              >
                View Options
              </Link>
            ) : (
              <AddToCartButton
                price={product.price}
                disabled={product.availability === "out_of_stock"}
                onClick={onAddToCart}
              />
            )}
            <CompareButton active={compareActive} onToggle={onCompareToggle} />
          </div>
        ) : null}
        {showActions && atelier ? (
          <div className="pt-1">
            <CompareButton active={compareActive} onToggle={onCompareToggle} />
          </div>
        ) : null}
      </div>
    </article>
  );
}
