"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Campaign } from "@/types/content";
import type { Brand, Product } from "@/types/catalog";
import { ProductCard } from "@/components/commerce/ProductCard";
import { productToCardModel } from "@/lib/product-mapper";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";

export function DealsView({
  campaigns,
  productsByCampaign,
  brands,
}: {
  campaigns: Campaign[];
  productsByCampaign: Record<string, Product[]>;
  brands: Brand[];
}) {
  const [showExpired, setShowExpired] = useState(false);
  const [activeSlug, setActiveSlug] = useState(
    campaigns.find((c) => c.status === "active")?.slug ?? campaigns[0]?.slug,
  );

  const visible = useMemo(
    () =>
      campaigns.filter((c) => (showExpired ? true : c.status !== "expired")),
    [campaigns, showExpired],
  );

  const selected =
    visible.find((c) => c.slug === activeSlug) ?? visible[0] ?? null;
  const products = selected ? productsByCampaign[selected.id] ?? [] : [];

  if (!campaigns.length) {
    return (
      <EmptyState
        title="No campaigns"
        description="Promotions appear when published by CMS/API."
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[length:var(--text-body-md)] text-gray">
          Discount and expiry values come from campaign fixtures — not invented live stock claims.
        </p>
        <label className="inline-flex items-center gap-2 text-[length:var(--text-label-md)]">
          <input
            type="checkbox"
            checked={showExpired}
            onChange={(e) => setShowExpired(e.target.checked)}
          />
          Show expired
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {visible.map((campaign) => (
          <button
            key={campaign.id}
            type="button"
            className={cn(
              "min-h-11 rounded-full border px-4 text-[length:var(--text-label-md)] font-semibold",
              selected?.id === campaign.id
                ? "border-ai-violet bg-soft-violet text-ai-violet"
                : "border-border bg-white",
            )}
            onClick={() => setActiveSlug(campaign.slug)}
          >
            {campaign.title}
            {campaign.status === "expired" ? " · Expired" : ""}
          </button>
        ))}
      </div>

      {!selected ? (
        <EmptyState title="No active deals" description="Enable expired campaigns to review past offers." />
      ) : (
        <section className="space-y-4">
          <div className="rounded-2xl border border-border bg-white p-5">
            <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
              {selected.discountLabel}
            </p>
            <h2 className="mt-1 text-[length:var(--text-headline-sm)] font-semibold">
              {selected.title}
            </h2>
            <p className="mt-2 text-[length:var(--text-body-md)] text-gray">{selected.summary}</p>
            <p className="mt-2 text-[length:var(--text-label-md)] text-outline">
              {selected.status === "expired" ? "Expired" : "Ends"}{" "}
              {new Date(selected.endsAt).toLocaleString()}
              {selected.status === "expired" ? " · campaign ended" : ""}
            </p>
            {selected.terms ? (
              <p className="mt-2 text-[length:var(--text-label-sm)] text-outline">{selected.terms}</p>
            ) : null}
            <Link
              href={`/deals/${selected.slug}`}
              className="mt-3 inline-block font-semibold text-ai-violet"
            >
              Campaign details
            </Link>
          </div>

          {selected.status === "expired" ? (
            <EmptyState
              title="Campaign expired"
              description="Eligible products are hidden from promotional filtering once a campaign ends."
            />
          ) : products.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => {
                const brand = brands.find((b) => b.id === product.brandId);
                const card = productToCardModel(product);
                if (brand) card.brand = brand.name;
                return (
                  <ProductCard
                    key={product.id}
                    product={card}
                    showActions={false}
                  />
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No products in this campaign"
              description="Product links resolve from catalog IDs when available."
            />
          )}
        </section>
      )}
    </div>
  );
}
