"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ProductCardModel } from "@/types/commerce";
import { liveAiRecommend, liveStartAiSession } from "@/services/live/ai-api";
import {
  liveGetContextRecommendations,
  liveSearchProducts,
} from "@/services/live/catalog-api";
import { productToCardModel } from "@/lib/product-mapper";
import { CmsProductCards } from "@/cms/sections/CmsProductCards";

type Mode = "loading" | "ai" | "catalog" | "empty";

/**
 * Attempts session-bound POST /ai/recommend.
 * On failure, falls back to deterministic GET /catalog/recommendations (not inventing AI scores).
 */
export function AiRecommendationClient({
  headline,
  query = "recommended for me",
  limit = 8,
}: {
  headline: string;
  query?: string;
  limit?: number;
}) {
  const [products, setProducts] = useState<ProductCardModel[]>([]);
  const [mode, setMode] = useState<Mode>("loading");

  useEffect(() => {
    let cancelled = false;

    async function catalogFallback(): Promise<ProductCardModel[]> {
      const ranked = await liveGetContextRecommendations({ context: "home", limit });
      return ranked.products.map(productToCardModel);
    }

    async function run() {
      try {
        const session = await liveStartAiSession("en");
        const token = session.data.session_token;
        const rec = await liveAiRecommend(token, query);
        const rows = rec.data.products ?? rec.data.items ?? [];
        const slugs = rows
          .map((r) => (typeof r.slug === "string" ? r.slug : null))
          .filter((s): s is string => Boolean(s))
          .slice(0, limit);

        if (slugs.length === 0) throw new Error("empty_ai");

        const cards: ProductCardModel[] = [];
        for (const slug of slugs) {
          const listing = await liveSearchProducts({
            page: 1,
            pageSize: 4,
            q: slug,
            sort: "newest",
          });
          const match = listing.items.find((p) => p.slug === slug) ?? listing.items[0];
          if (match) cards.push(productToCardModel(match));
        }

        if (!cancelled && cards.length > 0) {
          setProducts(cards);
          setMode("ai");
          return;
        }
        throw new Error("unresolved");
      } catch {
        try {
          const cards = await catalogFallback();
          if (!cancelled && cards.length > 0) {
            setProducts(cards);
            setMode("catalog");
            return;
          }
        } catch {
          /* empty */
        }
        if (!cancelled) {
          setProducts([]);
          setMode("empty");
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [query, limit]);

  const subtitle =
    mode === "ai"
      ? "Suggestions returned by the shopping assistant for products in the catalog."
      : mode === "catalog"
        ? "Catalog popularity ranking (deterministic). Not a learned recommender."
        : mode === "loading"
          ? "Loading recommendations…"
          : "Recommendations are unavailable right now.";

  return (
    <section className="w-full bg-surface py-10 md:py-16" data-cms-section="ai_recommendation">
      <div className="container-shop">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="typo-editorial text-[length:var(--text-headline-xl)] text-charcoal">{headline}</h2>
            <p className="mt-2 text-sm text-muted" data-ai-mode={mode}>
              {subtitle}
            </p>
          </div>
          <Link href="/ai" className="text-sm font-semibold text-primary">
            Ask ShopMind AI
          </Link>
        </div>
        <CmsProductCards
          products={products}
          layout="carousel"
          emptyTitle={mode === "loading" ? "Loading…" : "Recommendations unavailable"}
        />
      </div>
    </section>
  );
}
