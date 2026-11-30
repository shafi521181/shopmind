"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AiSearchResponse } from "@/types/ai";
import type { Brand } from "@/types/catalog";
import { runAiSearch } from "@/services/ai-search";
import { AIRecommendationCard } from "@/components/ai/AIRecommendationCard";
import { SuggestedPromptChips } from "@/components/ai/SuggestedPromptChips";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { productToCardModel } from "@/lib/product-mapper";
import { useCommerce } from "@/providers/CommerceProvider";
import { useBagActions } from "@/hooks/useBagActions";
import { useToast } from "@/components/ui/Toast";
import { AssistantComposer } from "./AssistantComposer";

export function AiSearchView({
  initialQuery,
  brands,
}: {
  initialQuery: string;
  brands: Brand[];
}) {
  const router = useRouter();
  const { toggleCompare, isCompared } = useCommerce();
  const { addToBag } = useBagActions();
  const { push } = useToast();
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<"ai" | "keyword">("ai");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [result, setResult] = useState<AiSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const requestId = useRef(0);

  const run = useCallback(
    async (q: string, nextMode: "ai" | "keyword") => {
      const trimmed = q.trim();
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const id = ++requestId.current;
      setLoading(true);

      const response = await runAiSearch({
        q: trimmed,
        mode: nextMode,
        listing: {
          availability: inStockOnly ? ["in_stock", "low_stock"] : [],
          page: 1,
          pageSize: 12,
          sort: "relevance",
          brand: [],
        },
        signal: controller.signal,
      });

      if (id !== requestId.current) return;
      setResult(response);
      setLoading(false);
    },
    [inStockOnly],
  );

  useEffect(() => {
    setQuery(initialQuery);
    void run(initialQuery, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery, inStockOnly]);

  const submit = (q: string, nextMode: "ai" | "keyword" = mode) => {
    setMode(nextMode);
    setQuery(q);
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    void run(q, nextMode);
  };

  const refine = (prompt: string) => {
    if (/in-stock|ইন-স্টক/i.test(prompt)) {
      setInStockOnly(true);
      return;
    }
    if (/compare/i.test(prompt) && result?.matches.length) {
      const ids = result.matches.slice(0, 2).map((m) => m.product.id);
      router.push(`/compare?ids=${ids.join(",")}`);
      return;
    }
    if (/budget|৳2,000|কমা/i.test(prompt) && result) {
      const max = (result.listing?.query.maxPrice ?? 15000) - 2000;
      submit(`${query} under ${Math.max(1000, max)}`);
      return;
    }
    if (/AI interpretation|Try AI/i.test(prompt)) {
      submit(query, "ai");
      return;
    }
    submit(prompt, "ai");
  };

  return (
    <div className="space-y-8">
      <header className="max-w-3xl space-y-3">
        <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
          AI Search
        </p>
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)] text-charcoal">
          Natural-language product discovery
        </h1>
        <p className="text-[length:var(--text-body-md)] text-gray">
          AI interpretation appears only when the service returns it. Keyword fallback and Shop filters always remain available.
        </p>
        <AssistantComposer
          placeholder="Try: commute headphones under ৳15,000 — or বাংলায় লিখুন"
          loading={loading}
          onCancel={() => abortRef.current?.abort()}
          onSend={(q) => submit(q)}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={mode === "ai" ? "soft" : "outline"}
            onClick={() => submit(query || initialQuery, "ai")}
          >
            AI mode
          </Button>
          <Button
            size="sm"
            variant={mode === "keyword" ? "soft" : "outline"}
            onClick={() => submit(query || initialQuery, "keyword")}
          >
            Keyword fallback
          </Button>
          <Link
            href="/ai"
            className="inline-flex h-9 items-center rounded-full px-4 text-[length:var(--text-label-md)] font-semibold text-ai-violet"
          >
            Open AI Studio
          </Link>
          <Link
            href="/shop"
            className="inline-flex h-9 items-center rounded-full px-4 text-[length:var(--text-label-md)] font-semibold text-charcoal"
          >
            Exit to Shop
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-border bg-white p-4">
            <h2 className="text-[length:var(--text-label-lg)] font-semibold">Filters</h2>
            <p className="mt-1 text-[length:var(--text-label-md)] text-gray">
              Structured filters run alongside AI results.
            </p>
            <div className="mt-3">
              <Checkbox
                label="In stock / low stock only"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
            </div>
            {result?.listing?.facets
              ?.find((f) => f.key === "brand")
              ?.options?.slice(0, 6)
              .map((opt) => (
                <p key={opt.value} className="mt-2 text-[length:var(--text-label-md)] text-gray">
                  {opt.label}
                  {typeof opt.count === "number" ? ` (${opt.count})` : ""}
                </p>
              ))}
            <Link
              href="/shop"
              className="mt-4 inline-block text-[length:var(--text-label-md)] font-semibold text-ai-violet"
            >
              Full shop filters
            </Link>
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-80 rounded-2xl" />
                ))}
              </div>
            </div>
          ) : null}

          {!loading && result?.status === "unavailable" ? (
            <ErrorState
              title="AI search unavailable"
              description={result.message}
              action={
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => submit(query, "keyword")}>
                    Try keyword search
                  </Button>
                  <Link href="/shop" className="font-semibold text-ai-violet underline">
                    Browse shop
                  </Link>
                </div>
              }
            />
          ) : null}

          {!loading && result?.intent ? (
            <section className="rounded-2xl border border-ai-violet/20 bg-soft-violet/30 p-5">
              <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
                Here’s what we understood
              </p>
              <p className="mt-2 text-[length:var(--text-body-md)] text-charcoal">
                {result.intent.summary}
              </p>
              {result.intent.constraints.length ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {result.intent.constraints.map((c) => (
                    <li
                      key={`${c.label}-${c.value}`}
                      className="rounded-full bg-white px-3 py-1 text-[length:var(--text-label-md)]"
                    >
                      <span className="text-outline">{c.label}: </span>
                      {c.value}
                    </li>
                  ))}
                </ul>
              ) : null}
              {result.status === "ambiguous" && result.intent.ambiguityHint ? (
                <p className="mt-3 text-[length:var(--text-label-md)] text-promo-ink">
                  {result.intent.ambiguityHint}
                </p>
              ) : null}
            </section>
          ) : null}

          {!loading && result && (result.status === "empty" || result.status === "ambiguous") && !result.matches.length ? (
            <EmptyState
              title={result.status === "ambiguous" ? "Ambiguous request" : "No matches"}
              description={result.message}
              action={
                <SuggestedPromptChips
                  prompts={result.refinements}
                  onSelect={refine}
                />
              }
            />
          ) : null}

          {!loading && result?.matches.length ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-[length:var(--text-headline-sm)] font-semibold">
                    Recommended matches
                  </h2>
                  <p className="text-[length:var(--text-label-md)] text-gray">
                    {result.matches.length} catalog result
                    {result.matches.length === 1 ? "" : "s"}
                    {result.mode === "keyword" ? " · keyword mode" : " · AI-assisted"}
                    {result.source === "fixture" ? " · fixture adapter" : ""}
                  </p>
                </div>
                <SuggestedPromptChips
                  prompts={result.refinements}
                  onSelect={refine}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {result.matches.map((match) => {
                  const brand = brands.find((b) => b.id === match.product.brandId);
                  const card = productToCardModel(match.product);
                  if (brand) card.brand = brand.name;
                  const primary =
                    match.product.variants.find((v) => v.availability !== "out_of_stock") ??
                    match.product.variants[0];
                  return (
                    <AIRecommendationCard
                      key={match.product.id}
                      product={card}
                      rationale={
                        match.rationale ??
                        (match.matchLabel
                          ? match.matchLabel
                          : undefined)
                      }
                      compareActive={isCompared(match.product.id)}
                      onCompareToggle={() => {
                        const r = toggleCompare(match.product.id);
                        if (!r.ok) {
                          push({
                            title: "Compare limit reached",
                            description: r.message,
                            tone: "error",
                          });
                        }
                      }}
                      onAddToCart={() => {
                        if (!primary) return;
                        void addToBag({
                          productId: match.product.id,
                          variantId: primary.id,
                          quantity: 1,
                        }).then((r) => {
                          push(
                            r.ok
                              ? {
                                  title: "Added to bag",
                                  description: match.product.title,
                                  tone: "success",
                                }
                              : {
                                  title: "Couldn’t add to bag",
                                  description: r.message,
                                  tone: "error",
                                },
                          );
                        });
                      }}
                    />
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
