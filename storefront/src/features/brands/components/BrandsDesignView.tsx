"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { brandsDesignPage as data } from "@/data/fixtures/brands-design";
import { catalogAssurancePoints } from "@/features/catalog/lib/catalog-assurance";
import type { Brand } from "@/types/catalog";

function Ms({
  name,
  className = "",
  filled = false,
}: {
  name: string;
  className?: string;
  filled?: boolean;
}) {
  return (
    <span
      className={`${filled ? "material-symbols-filled" : "material-symbols-outlined"} ${className}`}
     aria-hidden data-ms={name} />
  );
}

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const TRUST_ICONS = ["price_check", "inventory_2", "local_shipping", "support_agent"] as const;

type BrandSort = "az" | "products";

function brandLetter(name: string): string {
  const first = name.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
}

function productCountLabel(count: number | undefined): string {
  const n = count ?? 0;
  return `${n} ${n === 1 ? "product" : "products"}`;
}

function BrandMark({ brand, size }: { brand: Brand; size: "md" | "lg" }) {
  const box = size === "lg" ? "h-16 w-16 text-headline-md" : "h-12 w-12 text-headline-sm";
  if (brand.imageUrl) {
    return (
      <div className={`relative ${box} shrink-0 overflow-hidden rounded-lg bg-surface-container`}>
        <Image src={brand.imageUrl} alt={brand.imageAlt ?? `${brand.name} logo`} fill className="object-contain p-1" sizes="64px" />
      </div>
    );
  }
  const initials = brand.name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  return (
    <div
      aria-hidden
      className={`flex ${box} shrink-0 items-center justify-center rounded-lg bg-primary-fixed font-headline-sm font-bold text-primary`}
    >
      {initials}
    </div>
  );
}

/** Brand directory over the live catalog (`GET /brands`). Counts are published products per brand. */
export function BrandsDesignView({ brands }: { brands: Brand[] }) {
  const [letter, setLetter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<BrandSort>("az");
  const [aiPrompt, setAiPrompt] = useState("");

  const totalProducts = brands.reduce((sum, b) => sum + (b.productCount ?? 0), 0);
  const availableLetters = useMemo(() => new Set(brands.map((b) => brandLetter(b.name))), [brands]);
  const spotlight = useMemo(
    () =>
      [...brands]
        .filter((b) => (b.productCount ?? 0) > 0)
        .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0) || a.name.localeCompare(b.name))
        .slice(0, 3),
    [brands],
  );

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = brands.filter((b) => {
      if (letter !== "all" && brandLetter(b.name) !== letter) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || (b.description ?? "").toLowerCase().includes(q);
    });
    const sorted = [...filtered].sort((a, b) =>
      sort === "products"
        ? (b.productCount ?? 0) - (a.productCount ?? 0) || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name),
    );
    if (sort === "products") return [{ letter: "★", brands: sorted }];
    const groups = new Map<string, Brand[]>();
    for (const brand of sorted) {
      const key = brandLetter(brand.name);
      groups.set(key, [...(groups.get(key) ?? []), brand]);
    }
    return [...groups.entries()].map(([key, items]) => ({ letter: key, brands: items }));
  }, [brands, letter, query, sort]);
  const visibleCount = sections.reduce((n, s) => n + s.brands.length, 0);

  const hero = data.hero;
  const heroStats = [
    { value: String(brands.length), label: brands.length === 1 ? "Brand" : "Brands", tone: "default" },
    { value: String(totalProducts), label: "Products", tone: "default" },
    { value: String(availableLetters.size), label: "A–Z Letters", tone: "primary" },
  ] as const;

  return (
    <main className="min-h-[calc(100vh-28rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* SECTION 1: BREADCRUMB & EDITORIAL HERO */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pt-space-lg pb-space-xl">
          <nav
            aria-label="Breadcrumb"
            className="mb-space-lg flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <span className="text-surface-variant">/</span>
            <span className="font-semibold text-on-surface">Brands</span>
          </nav>

          <div className="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div className="flex flex-col items-start pr-0 lg:col-span-6 lg:pr-space-lg">
              <div className="mb-space-md inline-flex items-center gap-space-xs rounded-full bg-primary-fixed px-space-md py-1 font-label-sm text-label-sm tracking-wider text-primary uppercase shadow-sm">
                <Ms name="verified" className="text-[15px]" filled />
                The Brand Directory
              </div>
              <h1 className="mb-space-md font-headline-2xl text-headline-2xl font-semibold tracking-tight text-on-surface">
                {hero.title}
              </h1>
              <p className="mb-space-xl max-w-xl font-body-xl text-body-xl text-on-surface-variant">
                Browse every brand in the store, A to Z, and explore the products each one has in
                the catalog today.
              </p>

              <div className="mb-space-xl flex w-full max-w-lg flex-wrap items-center gap-space-lg rounded-xl bg-surface-container-lowest p-space-md shadow-sm">
                {heroStats.map((stat, i) => (
                  <div key={stat.label} className="contents">
                    {i > 0 ? (
                      <div className="h-8 w-1 rounded-full bg-surface-container-high" />
                    ) : null}
                    <div className="flex flex-col">
                      <span
                        className={`font-price-display text-price-display ${
                          stat.tone === "primary" ? "text-primary-container" : "text-on-surface"
                        }`}
                      >
                        {stat.value}
                      </span>
                      <span className="font-label-sm text-label-sm tracking-wide text-on-surface-variant uppercase">
                        {stat.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <a
                href="#directory"
                className="group inline-flex items-center gap-space-sm rounded-full bg-inverse-surface px-space-xl py-space-sm font-label-lg text-label-lg font-semibold text-inverse-on-surface shadow-sm transition-all duration-200 hover:bg-tertiary"
              >
                <span>Browse the Directory</span>
                <Ms
                  name="arrow_downward"
                  className="text-[18px] transition-transform group-hover:translate-y-0.5"
                />
              </a>
            </div>

            <div className="relative mt-space-lg lg:col-span-6 lg:mt-0">
              <div className="relative w-full overflow-hidden rounded-xl bg-surface-container-lowest p-space-md shadow-md">
                <div className="grid h-[480px] grid-cols-12 gap-space-sm">
                  <div className="group relative col-span-7 h-full overflow-hidden rounded-lg">
                    <Image
                      src={hero.collage.main.src}
                      alt=""
                      fill
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      sizes="(max-width: 1024px) 60vw, 35vw"
                    />
                  </div>

                  <div className="col-span-5 flex h-full flex-col gap-space-sm">
                    <div className="group relative h-1/2 overflow-hidden rounded-lg">
                      <Image
                        src={hero.collage.leather.src}
                        alt=""
                        fill
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        sizes="(max-width: 1024px) 40vw, 20vw"
                      />
                    </div>
                    <div className="group relative h-1/2 overflow-hidden rounded-lg">
                      <Image
                        src={hero.collage.ceramic.src}
                        alt=""
                        fill
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        sizes="(max-width: 1024px) 40vw, 20vw"
                      />
                    </div>
                  </div>
                </div>

                <div className="absolute -bottom-space-sm -left-space-sm flex max-w-xs items-center gap-space-sm rounded-xl bg-primary-container p-space-md text-on-primary shadow-lg">
                  <Ms name="storefront" className="text-[24px]" />
                  <div>
                    <p className="font-label-md text-label-md leading-tight font-bold">
                      {brands.length} {brands.length === 1 ? "brand" : "brands"} in the catalog
                    </p>
                    <p className="font-label-sm text-label-sm leading-tight text-on-primary-container opacity-90">
                      Counts reflect currently published products
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: A-Z DIRECTORY TOOLBAR */}
        <section
          id="directory"
          className="sticky top-20 z-40 bg-surface/95 shadow-sm backdrop-blur-md transition-all duration-300"
        >
          <div className="mx-auto max-w-[1440px] px-margin py-space-sm">
            <div className="flex flex-col items-center justify-between gap-space-md lg:flex-row">
              <div className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto py-1 lg:w-auto">
                <button
                  type="button"
                  aria-pressed={letter === "all"}
                  onClick={() => setLetter("all")}
                  className={`rounded-full px-space-sm py-1 font-label-md text-label-md transition-colors ${
                    letter === "all"
                      ? "bg-inverse-surface font-semibold text-inverse-on-surface shadow-sm"
                      : "text-on-surface hover:bg-surface-container-high"
                  }`}
                >
                  All
                </button>
                {[...ALPHABET, ...(availableLetters.has("#") ? ["#"] : [])].map((l) => {
                  const available = availableLetters.has(l);
                  const active = letter === l;
                  if (!available) {
                    return (
                      <button
                        key={l}
                        type="button"
                        disabled
                        className="cursor-not-allowed rounded px-2 py-1 font-label-md text-label-md text-on-surface-variant/40"
                      >
                        {l}
                      </button>
                    );
                  }
                  return (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLetter(l)}
                      className={`relative flex flex-col items-center rounded px-2 py-1 font-label-md text-label-md transition-colors ${
                        active
                          ? "bg-primary-container font-bold text-on-primary shadow-sm"
                          : "text-on-surface hover:bg-surface-container-high"
                      }`}
                    >
                      {l}
                      <span
                        className={`mt-0.5 h-1 w-1 rounded-full ${
                          active ? "bg-on-primary" : "bg-primary-container"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex w-full items-center gap-space-sm lg:w-auto">
                <div className="relative flex w-full items-center rounded-full bg-surface-container-lowest px-space-md py-1.5 shadow-sm lg:w-72">
                  <Ms name="search" className="mr-space-xs text-[18px] text-on-surface-variant" />
                  <input
                    className="w-full bg-transparent font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
                    placeholder="Search brands..."
                    aria-label="Search brands"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-space-xs whitespace-nowrap rounded-full bg-surface-container-lowest px-space-md py-1.5 font-label-md text-label-md text-on-surface shadow-sm">
                  <span className="text-on-surface-variant">Sort:</span>
                  <select
                    aria-label="Sort brands"
                    value={sort}
                    onChange={(e) => setSort(e.target.value as BrandSort)}
                    className="cursor-pointer bg-transparent font-semibold outline-none"
                  >
                    <option value="az">A–Z</option>
                    <option value="products">Most Products</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: THE SPOTLIGHT (largest brands by published products) */}
        {spotlight.length > 0 ? (
          <section className="mx-auto w-full max-w-[1440px] px-margin pt-space-xl pb-space-xl">
            <div className="mb-space-lg flex flex-col">
              <span className="mb-space-xs font-label-sm text-label-sm font-semibold tracking-widest text-primary-container uppercase">
                {data.spotlight.eyebrow}
              </span>
              <div className="flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
                <h2 className="font-headline-xl text-headline-xl font-semibold tracking-tight text-on-surface">
                  The Largest Collections
                </h2>
                <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
                  Brands with the most products currently in the catalog.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
              {spotlight.map((brand, i) => (
                <Link
                  key={brand.id}
                  href={`/brands/${brand.slug}`}
                  className={`group flex flex-col justify-between rounded-xl p-space-lg shadow-md transition-all duration-300 hover:shadow-xl ${
                    i === 0
                      ? "bg-gradient-to-b from-primary-fixed/30 to-surface-container-lowest bg-surface-container-lowest"
                      : "bg-surface-container-lowest"
                  }`}
                >
                  <div>
                    <div className="mb-space-md flex items-center gap-space-md">
                      <BrandMark brand={brand} size="lg" />
                      <span className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
                        {brand.name}
                      </span>
                    </div>
                    {brand.description ? (
                      <p className="mb-space-md line-clamp-3 font-body-md text-body-md text-on-surface-variant">
                        {brand.description}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between border-t border-surface-container pt-space-md">
                    <span className="font-label-md text-label-md font-medium text-on-surface-variant">
                      {productCountLabel(brand.productCount)}
                    </span>
                    <span className="inline-flex items-center gap-space-xs font-label-lg text-label-lg font-semibold text-primary transition-colors group-hover:text-primary-container">
                      <span>Explore</span>
                      <Ms name="arrow_forward" className="text-[18px] transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* SECTION 4: A-Z DIRECTORY */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pt-space-lg pb-space-xl">
          <div className="mb-space-xl flex items-center justify-between">
            <div>
              <h2 className="font-headline-lg text-headline-lg font-semibold tracking-tight text-on-surface">
                All Brands
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant" aria-live="polite">
                Showing {visibleCount} of {brands.length} {brands.length === 1 ? "brand" : "brands"}
              </p>
            </div>
          </div>

          {visibleCount === 0 ? (
            <div className="rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-sm">
              <p className="font-headline-sm text-headline-sm text-on-surface">No brands match</p>
              <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
                {brands.length === 0 ? "No brands are published yet." : "Try another letter or search term."}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-space-xl" data-testid="brand-directory">
              {sections.map((section, idx) => (
                <div key={section.letter} className="contents">
                  {idx > 0 ? <div className="h-px w-full bg-surface-variant/40" /> : null}
                  <div className="flex flex-col items-start gap-gutter md:flex-row">
                    <div className="flex shrink-0 items-center gap-space-xs md:w-24 md:flex-col md:items-start">
                      <span
                        className={`font-headline-2xl text-headline-2xl font-bold ${
                          letter === section.letter ? "text-primary" : "text-primary-container"
                        }`}
                      >
                        {section.letter}
                      </span>
                      <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                        {section.brands.length} {section.brands.length === 1 ? "brand" : "brands"}
                      </span>
                    </div>
                    <div className="grid w-full flex-1 grid-cols-1 gap-gutter md:grid-cols-2 xl:grid-cols-3">
                      {section.brands.map((brand) => (
                        <div
                          key={brand.id}
                          className="group flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-all duration-200 hover:shadow-md"
                        >
                          <div>
                            <div className="mb-space-sm flex items-center gap-space-sm">
                              <BrandMark brand={brand} size="md" />
                              <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                                {brand.name}
                              </span>
                            </div>
                            {brand.description ? (
                              <p className="mb-space-md line-clamp-3 font-body-md text-body-md text-on-surface-variant">
                                {brand.description}
                              </p>
                            ) : null}
                            {brand.websiteUrl ? (
                              <a
                                href={brand.websiteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mb-space-md inline-flex items-center gap-1 font-label-sm text-label-sm text-primary hover:underline"
                              >
                                Official website <Ms name="open_in_new" className="text-[14px]" />
                              </a>
                            ) : null}
                          </div>
                          <div className="flex items-center justify-between border-t border-surface-container pt-space-sm">
                            <span className="font-label-sm text-label-sm text-on-surface-variant">
                              {productCountLabel(brand.productCount)}
                            </span>
                            <Link
                              href={`/brands/${brand.slug}`}
                              aria-label={`Explore ${brand.name}`}
                              className="flex items-center gap-1 font-label-md text-label-md font-semibold text-on-surface transition-colors group-hover:text-primary"
                            >
                              <span>Explore</span>
                              <Ms name="arrow_forward" className="text-[16px]" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 5: AI BRAND ADVISOR */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pt-space-lg pb-space-xl">
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary-fixed/40 via-surface-container-lowest to-surface-container-low p-space-xl shadow-md">
            <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-primary-container/10 blur-3xl" />
            <div className="relative z-10 max-w-3xl">
              <div className="mb-space-sm inline-flex items-center gap-space-xs rounded-full bg-primary-container px-space-md py-1 font-label-sm text-label-sm tracking-wider text-on-primary uppercase shadow-sm">
                <Ms name="auto_awesome" className="text-[16px]" />
                ShopMind Concierge
              </div>
              <h2 className="mb-space-xs font-headline-xl text-headline-xl font-semibold tracking-tight text-on-surface">
                {data.ai.title}
              </h2>
              <p className="mb-space-lg font-body-lg text-body-lg text-on-surface-variant">
                Describe what you’re looking for and the concierge will help you find matching
                brands and products.
              </p>

              <form
                action="/ai"
                className="relative flex items-center rounded-full bg-surface-container-lowest p-space-xs shadow-md"
              >
                <div className="mr-space-sm flex items-center pl-space-md text-primary-container">
                  <Ms name="auto_awesome" className="text-[22px]" />
                </div>
                <input
                  name="q"
                  className="flex-1 bg-transparent py-space-sm font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
                  placeholder="e.g. a minimalist brand for everyday audio"
                  aria-label="Ask the concierge about brands"
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                />
                <button
                  type="submit"
                  className="flex items-center gap-space-xs rounded-full bg-primary-container px-space-lg py-space-sm font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-all duration-200 hover:bg-primary"
                >
                  <span>Consult AI</span>
                  <Ms name="send" className="text-[18px]" />
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* SECTION 6: TRUST STRIP */}
        <section className="mx-auto w-full max-w-[1440px] px-margin pt-space-md pb-space-xl">
          <div className="grid grid-cols-1 gap-gutter rounded-xl bg-surface-container-lowest p-space-xl shadow-sm md:grid-cols-2 lg:grid-cols-4">
            {catalogAssurancePoints.map((pillar, index) => (
              <div key={pillar.title} className="flex items-start gap-space-md">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
                  <Ms name={TRUST_ICONS[index] ?? "verified_user"} className="text-[20px]" />
                </div>
                <div>
                  <h3 className="mb-1 font-headline-sm text-headline-sm font-semibold text-on-surface">
                    {pillar.title}
                  </h3>
                  <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                    {pillar.href ? (
                      <Link href={pillar.href} className="underline-offset-4 hover:text-primary hover:underline">
                        {pillar.description}
                      </Link>
                    ) : (
                      pillar.description
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
