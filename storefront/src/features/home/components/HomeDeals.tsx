"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HomepageVaultDeals } from "@/types/homepage";
import type { ProductCardModel } from "@/types/commerce";
import { useBagActions } from "@/hooks/useBagActions";
import { useWishlist } from "@/providers/WishlistProvider";
import { useCurrency } from "@/providers/CurrencyProvider";
import { useToast } from "@/components/ui/Toast";
import { formatMoney } from "@/lib/format-money";
import { cn } from "@/lib/cn";
import { VaultCountdown } from "./VaultCountdown";

function discountBadge(product: ProductCardModel): string | null {
  const fromBadges = product.badges?.find((b) => /\d+\s*%\s*OFF/i.test(b));
  if (fromBadges) return fromBadges;
  const compare = product.compareAtPrice?.amount;
  if (!compare || compare <= product.price.amount) return null;
  const pct = Math.round(((compare - product.price.amount) / compare) * 100);
  return pct > 0 ? `${pct}% OFF` : null;
}

function VaultProductCard({ product }: { product: ProductCardModel }) {
  const { canQuickAdd, addToBag } = useBagActions();
  const { isSaved, toggle } = useWishlist();
  const { displayMoney } = useCurrency();
  const { push } = useToast();
  const [adding, setAdding] = useState(false);
  const variantId = product.defaultVariantId;
  const cartReady = canQuickAdd(product.id, variantId, product.availability);
  const badge = discountBadge(product);
  const href = `/products/${product.slug}`;
  const out = product.availability === "out_of_stock";
  const saved = isSaved(product.id);
  const shown = displayMoney(product.price.amount, product.price.currency || "BDT");
  const compare = product.compareAtPrice
    ? displayMoney(product.compareAtPrice.amount, product.compareAtPrice.currency || "BDT")
    : null;
  const hasCompare = Boolean(compare && compare.amount > shown.amount);

  const bagClassName =
    "flex w-full items-center justify-center gap-2 rounded-full bg-surface-container py-2.5 font-label-md text-label-md font-semibold text-on-surface transition-colors hover:bg-inverse-surface hover:text-inverse-on-surface disabled:opacity-50";

  return (
    <article
      className={cn(
        "group flex shrink-0 snap-start flex-col justify-between rounded-2xl bg-surface-container-lowest p-4 shadow-sm transition-all duration-300 hover:shadow-md",
        "h-full w-[min(78vw,17.5rem)] sm:w-[calc((100%-1.5rem)/2)] md:w-[calc((100%-3rem)/3)] xl:w-[calc((100%-4.5rem)/4)]",
      )}
    >
      <div className="relative mb-4 aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-container">
        <Link href={href} className="absolute inset-0 block" aria-label={product.title}>
          <Image
            src={product.imageUrl || "/placeholders/product.svg"}
            alt={product.imageAlt || product.title}
            fill
            sizes="(max-width: 640px) 78vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {badge ? (
          <span className="absolute top-3 left-3 rounded-full bg-secondary-container px-2.5 py-1 font-label-sm text-label-sm font-bold text-on-secondary shadow-sm">
            {badge}
          </span>
        ) : null}
        <button
          type="button"
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
          onClick={() => toggle(product.id)}
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest/80 text-on-surface shadow-sm transition-colors hover:bg-surface-container-lowest"
        >
          <span
            className="material-symbols-outlined text-[18px]"
            aria-hidden
            style={saved ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            favorite
          </span>
        </button>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
          <span className="truncate">{product.brand || "\u00A0"}</span>
          {typeof product.rating === "number" ? (
            <span className="flex items-center gap-0.5 text-secondary">
              <span
                className="material-symbols-outlined text-[14px]"
                aria-hidden
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                star
              </span>{" "}
              {product.rating.toFixed(1)}
              {typeof product.reviewCount === "number" ? ` (${product.reviewCount})` : null}
            </span>
          ) : null}
        </div>
        <h3 className="mb-2 line-clamp-1 font-headline-sm text-headline-sm font-medium text-on-surface">
          <Link href={href}>{product.title}</Link>
        </h3>
        <div className="mb-4 flex items-baseline gap-2">
          <span className="font-price-display text-price-display text-on-surface">
            {formatMoney({
              amount: shown.amount,
              currency: shown.currency,
              estimated: shown.estimated,
            })}
          </span>
          {hasCompare && compare ? (
            <span className="font-body-md text-body-md text-outline line-through">
              {formatMoney({
                amount: compare.amount,
                currency: compare.currency,
                estimated: compare.estimated,
              })}
            </span>
          ) : null}
        </div>
        {cartReady && variantId ? (
          <button
            type="button"
            disabled={out || adding}
            className={bagClassName}
            onClick={() => {
              setAdding(true);
              void addToBag({
                productId: product.id,
                variantId,
                quantity: 1,
              }).then((result) => {
                setAdding(false);
                if (!result.ok) {
                  push({
                    title: "Couldn’t add to bag",
                    description: result.message,
                    tone: "error",
                  });
                  return;
                }
                push({ title: "Added to bag", description: product.title, tone: "success" });
              });
            }}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden>
              keyboard_double_arrow_left
            </span>
            <span>{adding ? "Adding…" : "Add to Bag"}</span>
          </button>
        ) : (
          <Link href={href} className={bagClassName}>
            <span className="material-symbols-outlined text-[16px]" aria-hidden>
              keyboard_double_arrow_left
            </span>
            <span>{out ? "View product" : "Select options"}</span>
          </Link>
        )}
      </div>
    </article>
  );
}

export function HomeDeals({ vault }: { vault: HomepageVaultDeals }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [paused, setPaused] = useState(false);
  const products = vault.products;
  const showArrows = vault.showArrows !== false && products.length > 1;

  const syncArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < max - 4);
  }, []);

  const scrollByCard = useCallback((dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.querySelector("article");
    const step = card ? card.getBoundingClientRect().width + 24 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    syncArrows();
    el.addEventListener("scroll", syncArrows, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncArrows) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", syncArrows);
      ro?.disconnect();
    };
  }, [products.length, syncArrows]);

  useEffect(() => {
    if (!vault.autoplay || products.length <= 1 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const el = scrollerRef.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= max - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollByCard(1);
      }
    }, 5200);
    return () => window.clearInterval(id);
  }, [vault.autoplay, products.length, paused, scrollByCard]);

  if (products.length === 0) return null;

  return (
    <section
      className="w-full bg-surface-low py-10 md:py-16"
      aria-labelledby="home-deals-heading"
      data-home-vault="flash-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-1">
            <div className="mb-1 inline-flex items-center gap-2">
              {vault.timedFlash ? (
                <span className="h-2.5 w-2.5 animate-ping rounded-full bg-secondary-container" />
              ) : (
                <span className="h-2.5 w-2.5 rounded-full bg-secondary-container/70" />
              )}
              <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-promo-ink">
                {vault.eyebrow}
              </span>
            </div>
            <h2
              id="home-deals-heading"
              className="typo-editorial text-[length:var(--text-headline-xl)] tracking-[-0.02em] text-charcoal"
            >
              {vault.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            {vault.timedFlash && vault.endsAt ? (
              <div className="flex items-center gap-2 rounded-full bg-surface-container-lowest px-4 py-2 shadow-sm">
                <span className="material-symbols-outlined text-secondary text-[20px]" aria-hidden>
                  timer
                </span>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Ending in
                </span>
                <VaultCountdown endsAt={vault.endsAt} />
              </div>
            ) : null}
            <Link
              href={vault.ctaHref || "/deals"}
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-inverse px-5 py-2.5 text-[length:var(--text-label-md)] font-semibold text-white transition-all hover:bg-tertiary"
            >
              {vault.ctaLabel || "View All Vault Drops"}
            </Link>
          </div>
        </div>

        <div className="relative">
          {showArrows ? (
            <>
              <button
                type="button"
                aria-label="Previous vault products"
                disabled={!canPrev}
                onClick={() => scrollByCard(-1)}
                className={cn(
                  "absolute left-0 top-1/2 z-10 hidden h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white text-charcoal shadow-[var(--shadow-soft)] transition md:inline-flex",
                  !canPrev && "pointer-events-none opacity-35",
                )}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next vault products"
                disabled={!canNext}
                onClick={() => scrollByCard(1)}
                className={cn(
                  "absolute right-0 top-1/2 z-10 hidden h-10 w-10 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-white text-charcoal shadow-[var(--shadow-soft)] transition md:inline-flex",
                  !canNext && "pointer-events-none opacity-35",
                )}
              >
                →
              </button>
            </>
          ) : null}

          <div
            ref={scrollerRef}
            className="-mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-0"
            onScroll={syncArrows}
          >
            {products.map((product) => (
              <VaultProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
