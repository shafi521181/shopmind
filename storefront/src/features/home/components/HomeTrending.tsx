"use client";

import { useState } from "react";
import type { ProductCardModel } from "@/types/commerce";
import { HomeProductGrid } from "./HomeProductGrid";
import { cn } from "@/lib/cn";

export function HomeTrending({
  trending,
  bestSellers,
}: {
  trending: ProductCardModel[];
  bestSellers: ProductCardModel[];
}) {
  const [tab, setTab] = useState<"trending" | "bestsellers">("trending");
  const products = tab === "trending" ? trending : bestSellers;

  return (
    <section className="w-full bg-surface-low py-10 md:py-16" aria-labelledby="home-trending-heading">
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary">
              Community pulse
            </span>
            <h2
              id="home-trending-heading"
              className="typo-editorial mt-1 text-[length:var(--text-headline-xl)] text-charcoal"
            >
              What Everyone’s Loving
            </h2>
          </div>
          <div className="inline-flex self-start rounded-full bg-surface-highest p-1 sm:self-auto">
            <button
              type="button"
              onClick={() => setTab("trending")}
              className={cn(
                "rounded-full px-5 py-2 text-[length:var(--text-label-md)] transition-all",
                tab === "trending"
                  ? "bg-white font-bold text-charcoal shadow-[var(--shadow-soft)]"
                  : "font-medium text-muted hover:text-charcoal",
              )}
            >
              Trending now
            </button>
            <button
              type="button"
              onClick={() => setTab("bestsellers")}
              className={cn(
                "rounded-full px-5 py-2 text-[length:var(--text-label-md)] transition-all",
                tab === "bestsellers"
                  ? "bg-white font-bold text-charcoal shadow-[var(--shadow-soft)]"
                  : "font-medium text-muted hover:text-charcoal",
              )}
            >
              Featured picks
            </button>
          </div>
        </div>

        <HomeProductGrid
          products={products}
          emptyTitle={tab === "trending" ? "No trending picks yet" : "No featured picks yet"}
        />
      </div>
    </section>
  );
}
