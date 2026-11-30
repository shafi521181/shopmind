"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HomepageCategory } from "@/types/homepage";
import { EmptyState } from "@/components/ui/EmptyState";
import { ArrowRight } from "@/components/icons";
import { cn } from "@/lib/cn";

const HOMEPAGE_CATEGORY_LIMIT = 5;
const AUTOPLAY_MS = 4200;

function CategoryCard({
  category,
  index,
  total,
  variant,
}: {
  category: HomepageCategory;
  index: number;
  total: number;
  variant: "mobile" | "desktop";
}) {
  const isFeatured = category.featured;
  const isWideTail = !isFeatured && index === total - 1;
  const mobile = variant === "mobile";

  return (
    <Link
      href={category.href}
      className={cn(
        "group relative flex flex-col justify-end overflow-hidden rounded-2xl bg-surface-container shadow-[var(--shadow-soft)] transition-all duration-500 hover:shadow-[var(--shadow-md)]",
        mobile
          ? "h-[240px] w-[min(78vw,18.5rem)] shrink-0 snap-center p-5"
          : cn(
              "p-6",
              isFeatured && "md:col-span-2 md:row-span-2 md:p-8",
              isWideTail && "md:col-span-2 lg:col-span-1",
            ),
      )}
    >
      <div className="absolute inset-0">
        <Image
          src={category.imageUrl}
          alt={category.imageAlt}
          fill
          sizes={
            mobile
              ? "80vw"
              : isFeatured
                ? "(max-width: 768px) 80vw, 50vw"
                : "(max-width: 768px) 80vw, 25vw"
          }
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-inverse/85 via-inverse/30 to-transparent" />
      </div>
      <div className="relative z-10 text-white">
        {category.pieceLabel ? (
          <span
            className={cn(
              "mb-2 inline-block text-[length:var(--text-label-sm)] uppercase tracking-wider text-white/70",
              isFeatured &&
                "rounded-full bg-white/20 px-2.5 py-1 font-semibold tracking-wider text-white backdrop-blur-md",
            )}
          >
            {category.pieceLabel}
          </span>
        ) : null}
        <h3
          className={cn(
            "typo-editorial font-medium text-white",
            isFeatured
              ? mobile
                ? "mb-1 text-[length:var(--text-headline-md)]"
                : "mb-1 text-[length:var(--text-headline-lg)]"
              : isWideTail
                ? "text-[length:var(--text-headline-sm)] md:text-[length:var(--text-headline-md)] lg:text-[length:var(--text-headline-sm)]"
                : "text-[length:var(--text-headline-sm)]",
          )}
        >
          {category.title}
        </h3>
        {category.subtitle && isFeatured ? (
          <p className="mb-4 hidden text-[length:var(--text-body-md)] text-white/80 md:block">
            {category.subtitle}
          </p>
        ) : null}
        <span className="mt-2 inline-flex items-center gap-1.5 text-[length:var(--text-label-md)] font-semibold text-primary-fixed transition-all group-hover:gap-2.5">
          Explore
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        </span>
      </div>
    </Link>
  );
}

export function HomeCategories({ categories }: { categories: HomepageCategory[] }) {
  const tiles = categories.slice(0, HOMEPAGE_CATEGORY_LIMIT);
  const count = tiles.length;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragRef = useRef(false);
  const activeRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const scrollToIndex = useCallback((next: number) => {
    const root = scrollerRef.current;
    if (!root) return;
    const card = root.children.item(next) as HTMLElement | null;
    if (!card) return;
    root.scrollTo({ left: card.offsetLeft - root.offsetLeft, behavior: "smooth" });
    setActive(next);
  }, []);

  const syncActiveFromScroll = useCallback(() => {
    const root = scrollerRef.current;
    if (!root || root.children.length === 0) return;
    const mid = root.scrollLeft + root.clientWidth / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    Array.from(root.children).forEach((child, i) => {
      const el = child as HTMLElement;
      const center = el.offsetLeft - root.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setActive(best);
  }, []);

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const mobileMq = window.matchMedia("(max-width: 767px)");
    const id = window.setInterval(() => {
      if (dragRef.current || !mobileMq.matches) return;
      const next = (activeRef.current + 1) % count;
      scrollToIndex(next);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(id);
  }, [count, paused, scrollToIndex]);

  return (
    <section className="w-full bg-surface py-10 md:py-16" id="categories" aria-labelledby="home-categories-heading">
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-[length:var(--text-label-sm)] font-semibold uppercase tracking-[0.14em] text-primary">
              Curated portfolios
            </span>
            <h2
              id="home-categories-heading"
              className="typo-editorial mt-2 text-[length:var(--text-headline-xl)] tracking-[-0.02em] text-charcoal"
            >
              Explore What You Love
            </h2>
          </div>
          <p className="max-w-md text-[length:var(--text-body-md)] text-muted">
            Distinct universes of craft, electronics, and self-care — browse without needing AI.
          </p>
        </div>

        {tiles.length === 0 ? (
          <EmptyState
            title="Categories unavailable"
            description="Category collections will appear when catalog data is connected."
          />
        ) : (
          <>
            {/* Mobile carousel: autoplay + dots */}
            <div
              className="md:hidden"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setPaused(false);
                }
              }}
            >
              <div
                ref={scrollerRef}
                className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                onScroll={syncActiveFromScroll}
                onPointerDown={() => {
                  dragRef.current = true;
                  setPaused(true);
                }}
                onPointerUp={() => {
                  dragRef.current = false;
                  window.setTimeout(() => setPaused(false), 1800);
                }}
                onPointerCancel={() => {
                  dragRef.current = false;
                  setPaused(false);
                }}
              >
                {tiles.map((category, index) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    index={index}
                    total={tiles.length}
                    variant="mobile"
                  />
                ))}
              </div>

              {count > 1 ? (
                <div className="mt-4 flex items-center justify-center gap-2" role="tablist" aria-label="Category slides">
                  {tiles.map((category, i) => (
                    <button
                      key={category.id}
                      type="button"
                      role="tab"
                      aria-label={`Go to ${category.title}`}
                      aria-selected={i === active}
                      onClick={() => {
                        setPaused(true);
                        scrollToIndex(i);
                        window.setTimeout(() => setPaused(false), 2200);
                      }}
                      className={cn(
                        "h-2 rounded-full transition-all duration-300",
                        i === active ? "w-6 bg-charcoal" : "w-2 bg-charcoal/25 hover:bg-charcoal/45",
                      )}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Tablet/desktop grid */}
            <div className="hidden auto-rows-[300px] grid-cols-3 gap-6 md:grid lg:grid-cols-4">
              {tiles.map((category, index) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  index={index}
                  total={tiles.length}
                  variant="desktop"
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
