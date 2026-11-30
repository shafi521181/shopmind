"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useWishlist } from "@/providers/WishlistProvider";
import { canAddVariant, catalogImageUrl, formatMinor, stockLabel } from "./format";
import type { ConciergeProduct } from "./types";

export function AiProductCard({
  product,
  pending,
  onAdd,
}: {
  product: ConciergeProduct;
  pending?: boolean;
  onAdd: (variantId: number) => Promise<void> | void;
}) {
  const wishlist = useWishlist();
  const matched = product.variants.filter((variant) => variant.matchesRequest);
  const initial = matched.length === 1 ? matched[0]?.id ?? null : product.variants.length === 1 ? product.variants[0]?.id ?? null : null;
  const [variantId, setVariantId] = useState<number | null>(initial);
  const [cartError, setCartError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const selected = useMemo(
    () => product.variants.find((variant) => variant.id === variantId) ?? null,
    [product.variants, variantId],
  );
  const imageUrl = catalogImageUrl(product.imageUrl);
  const price = selected?.priceAmountMinor ?? product.priceAmountMinor;
  const availability = selected?.availability ?? product.availability;
  const needsChoice = product.variants.length > 1 && !selected;
  const busy = Boolean(pending || adding);
  const addable = Boolean(selected) && canAddVariant(availability) && !needsChoice;
  const productKey = String(product.id);
  const saved = wishlist.isSaved(productKey);

  return (
    <article className="flex flex-col gap-space-xs rounded-lg bg-surface-container-lowest p-space-xs shadow-sm">
      <div className="flex gap-space-sm p-space-xs">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-surface-container">
          {imageUrl ? (
            // Catalog files are served by the API origin. Storage URLs may still advertise APP_URL.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={product.imageAlt || product.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full items-center justify-center px-1 text-center font-label-sm text-[10px] text-on-surface-variant">
              No image
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className="font-label-sm text-[10px] font-bold uppercase tracking-wider text-primary">
              {product.category ?? "Catalog"}
            </p>
            <h3 className="truncate font-headline-sm text-base leading-snug text-on-surface">{product.title}</h3>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-space-xs">
              <span className="font-price-display text-base text-on-surface">
                {formatMinor(price, product.currency) ?? "Price unavailable"}
              </span>
              {product.compareAtAmountMinor && product.compareAtAmountMinor > (price ?? 0) ? (
                <span className="font-label-sm text-[11px] text-on-surface-variant line-through">
                  {formatMinor(product.compareAtAmountMinor, product.currency)}
                </span>
              ) : null}
            </div>
          </div>
          <p className="mt-1 flex items-center gap-space-xs font-label-sm text-[11px] font-medium text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary-container" aria-hidden />
            {stockLabel(availability)}
          </p>
        </div>
      </div>
      {product.variants.length > 1 ? (
        <label className="flex flex-col gap-1 px-space-xs font-label-sm text-label-sm text-on-surface">
          Variant
          <select
            className="rounded-md border border-outline-variant bg-surface-container-lowest px-2 py-1 text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            value={variantId ?? ""}
            onChange={(event) => setVariantId(event.target.value ? Number(event.target.value) : null)}
          >
            <option value="">Select a variant</option>
            {product.variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.name} · {stockLabel(variant.availability)}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {cartError ? <p className="px-space-xs font-label-sm text-error">{cartError}</p> : null}
      <div className="grid grid-cols-2 gap-space-xs">
        <button
          type="button"
          disabled={!addable || busy}
          className="flex items-center justify-center gap-1 rounded-md bg-inverse-surface px-space-sm py-2 font-label-sm text-label-sm text-inverse-on-surface shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          onClick={() => {
            if (!selected || busy) return;
            setCartError(null);
            setAdding(true);
            Promise.resolve(onAdd(selected.id))
              .catch((err: unknown) => {
                const message =
                  err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string"
                    ? (err as { message: string }).message
                    : "Could not add this variant to the bag.";
                setCartError(message || "Could not add this variant to the bag.");
              })
              .finally(() => setAdding(false));
          }}
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden>shopping_bag</span>
          Add to Bag
        </button>
        {product.slug ? (
          <Link
            href={`/products/${product.slug}`}
            className="flex items-center justify-center rounded-md bg-surface-container px-space-sm py-2 text-center font-label-sm text-label-sm text-on-surface hover:bg-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            View Product
          </Link>
        ) : (
          <span className="flex items-center justify-center rounded-md bg-surface-container px-space-sm py-2 font-label-sm text-label-sm text-on-surface-variant">
            No product page
          </span>
        )}
      </div>
    </article>
  );
}
