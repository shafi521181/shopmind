"use client";

import Link from "next/link";
import type { ProductCardModel } from "@/types/commerce";
import { HomeProductGrid } from "./HomeProductGrid";

export function HomeFeaturedProducts({ products }: { products: ProductCardModel[] }) {
  return (
    <section className="w-full bg-surface py-10 md:py-16" id="featured" aria-labelledby="home-featured-heading">
      <div className="container-shop">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary">
              Atelier selection
            </span>
            <h2
              id="home-featured-heading"
              className="typo-editorial mt-1 text-[length:var(--text-headline-xl)] text-charcoal"
            >
              The Edit — Featured Picks
            </h2>
          </div>
          <div
            className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:max-w-none lg:overflow-visible lg:px-0 lg:pb-0"
            role="navigation"
            aria-label="Featured category filters"
          >
            <Link
              href="/shop"
              className="shrink-0 rounded-full bg-inverse px-4 py-2 text-[length:var(--text-label-md)] font-semibold whitespace-nowrap text-white"
            >
              All categories
            </Link>
            <Link
              href="/categories/fashion-silks"
              className="shrink-0 rounded-full bg-surface-low px-4 py-2 text-[length:var(--text-label-md)] font-medium whitespace-nowrap text-muted transition-colors hover:text-charcoal"
            >
              Wearable craft
            </Link>
            <Link
              href="/categories/audio-tech"
              className="shrink-0 rounded-full bg-surface-low px-4 py-2 text-[length:var(--text-label-md)] font-medium whitespace-nowrap text-muted transition-colors hover:text-charcoal"
            >
              Nordic tech
            </Link>
          </div>
        </div>

        <HomeProductGrid products={products} />
      </div>
    </section>
  );
}
