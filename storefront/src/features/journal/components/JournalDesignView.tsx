"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { journalDesignFixture as data } from "@/data/fixtures/journal-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

export function JournalDesignView() {
  const searchRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="min-h-[calc(100vh-20rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* Sticky masthead */}
        <section className="sticky top-20 z-40 w-full bg-surface-container-lowest shadow-[0_2px_12px_rgba(23,23,23,0.03)]">
          <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-margin-sm py-3.5 md:flex-row lg:px-margin">
            <div className="scrollbar-none flex w-full min-w-0 max-w-full items-center gap-6 overflow-x-auto overscroll-x-contain py-1 md:w-auto">
              <div className="flex shrink-0 items-center gap-2 font-label-sm text-label-sm tracking-widest text-on-surface-variant uppercase">
                {data.breadcrumb.map((crumb, i) => (
                  <span key={crumb.label} className="contents">
                    {i > 0 ? <span className="text-outline-variant">/</span> : null}
                    {crumb.href ? (
                      <Link href={crumb.href} className="transition-colors hover:text-primary">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-semibold text-on-surface">{crumb.label}</span>
                    )}
                  </span>
                ))}
              </div>
              <div className="hidden h-4 w-px shrink-0 bg-surface-container-high sm:block" />
              <nav className="flex shrink-0 items-center gap-6 whitespace-nowrap font-label-md text-label-md">
                {data.tabs.map((tab) => (
                  <Link
                    key={tab.label}
                    href={tab.href}
                    className={
                      tab.active
                        ? "border-b-2 border-primary-container pb-1 font-semibold text-primary text-on-surface"
                        : "flex items-center gap-1 pb-1 text-on-surface-variant transition-colors hover:text-on-surface"
                    }
                  >
                    <span>{tab.label}</span>
                    {tab.dot ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-secondary-container" />
                    ) : null}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="flex w-full shrink-0 items-center justify-end gap-4 md:w-auto">
              <div className="relative w-full md:w-72">
                <Ms
                  name="search"
                  className="absolute top-2.5 left-3 text-[18px] text-outline"
                />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Search stories, guides... ⌘K"
                  className="w-full rounded-full bg-surface-container-low py-1.5 pr-12 pl-9 font-body-md text-body-md text-on-surface shadow-sm placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                />
                <span className="absolute top-2 right-3 rounded bg-surface-container px-1.5 py-0.5 font-mono font-label-sm text-[10px] text-outline">
                  ⌘K
                </span>
              </div>
              <span className="hidden rounded-full bg-surface-container-high px-3 py-1.5 font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase xl:inline-flex">
                {data.issue}
              </span>
            </div>
          </div>
        </section>

        {/* Intro */}
        <section className="w-full bg-surface px-margin-sm pt-12 pb-8 lg:px-margin">
          <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 pb-8 md:flex-row md:items-end">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary-fixed px-3 py-1 font-label-sm text-label-sm font-semibold tracking-wider text-on-primary-fixed uppercase">
                <Ms name="auto_awesome" className="text-[15px]" />
                <span>{data.intro.badge}</span>
              </div>
              <h1 className="font-headline-2xl text-headline-2xl leading-[1.08] tracking-tight text-on-surface">
                {data.intro.titleLead}{" "}
                <span className="block font-headline-xl text-headline-xl font-normal text-on-surface-variant italic sm:inline">
                  {data.intro.titleItalic}
                </span>
              </h1>
            </div>
            <p className="max-w-md pb-2 font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
              {data.intro.blurb}
            </p>
          </div>
        </section>

        {/* Cover story */}
        <section className="w-full px-margin-sm pb-20 lg:px-margin">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm lg:grid-cols-12">
            <div className="group relative min-h-[460px] overflow-hidden bg-surface-container-highest lg:col-span-7 lg:min-h-[640px] xl:col-span-8">
              <div
                className="h-full w-full bg-cover bg-center transition-transform duration-700 group-hover:scale-[1.02]"
                style={{ backgroundImage: `url('${data.cover.imageUrl}')` }}
                role="img"
                aria-label={data.cover.imageAlt}
              />
              <div className="absolute top-6 left-6 flex flex-wrap gap-2.5">
                <span className="rounded-full bg-inverse-surface/85 px-3.5 py-1.5 font-label-sm text-label-sm font-semibold tracking-widest text-inverse-on-surface uppercase backdrop-blur-md">
                  {data.cover.badgeRead}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-primary-container/90 px-3.5 py-1.5 font-label-sm text-label-sm font-semibold tracking-wider text-on-primary uppercase backdrop-blur-md">
                  <Ms name="shopping_bag" className="text-[14px]" />
                  {data.cover.badgeShop}
                </span>
              </div>
              <div className="absolute right-6 bottom-6 left-6 hidden items-center justify-between rounded-xl bg-inverse-surface/40 px-4 py-2.5 font-label-sm text-label-sm text-surface backdrop-blur-md sm:flex">
                <span className="flex items-center gap-2">
                  <Ms name="photo_camera" className="text-[16px] text-primary-fixed" />
                  {data.cover.photoCredit}
                </span>
                <span className="tracking-widest uppercase">{data.cover.lens}</span>
              </div>
            </div>
            <div className="flex flex-col justify-between bg-surface-container-lowest p-8 sm:p-12 lg:col-span-5 xl:col-span-4">
              <div className="space-y-5">
                <div className="flex items-center gap-2 font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  <span className="h-2 w-2 rounded-full bg-primary-container" />
                  {data.cover.category}
                </div>
                <h2 className="font-headline-xl text-headline-xl leading-tight tracking-tight text-on-surface">
                  {data.cover.title}
                </h2>
                <p className="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                  {data.cover.body}
                </p>
                <div className="flex items-center gap-3 pt-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high font-headline-sm text-headline-sm font-bold text-on-surface">
                    {data.cover.authorInitials}
                  </div>
                  <div className="flex flex-col font-body-md text-body-md">
                    <span className="font-semibold text-on-surface">{data.cover.author}</span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {data.cover.authorMeta}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-8 space-y-3 rounded-xl bg-surface-container-low p-[1.125rem] pt-6">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
                    {data.cover.capsuleEyebrow}
                  </span>
                  <span className="font-label-sm text-label-sm font-semibold text-primary">
                    {data.cover.capsuleVerified}
                  </span>
                </div>
                <div className="space-y-2">
                  {data.cover.products.map((p) => (
                    <Link
                      key={p.name}
                      href={p.href}
                      className="group flex items-center justify-between rounded-lg bg-surface-container-lowest p-2.5 transition-all hover:shadow-md"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded bg-surface-container-high text-on-surface">
                          <Ms name={p.icon} className="text-[18px]" />
                        </span>
                        <span className="font-body-md text-body-md font-medium text-on-surface transition-colors group-hover:text-primary">
                          {p.name}
                        </span>
                      </div>
                      <span className="font-price-display text-body-md font-bold text-on-surface">
                        {p.price}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
                  <Link
                    href={data.cover.readHref}
                    className="w-full rounded-full bg-on-surface px-5 py-3 text-center font-label-lg text-label-lg font-semibold text-surface shadow-sm transition-all hover:bg-inverse-surface"
                  >
                    {data.cover.readCta}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSaved(true)}
                    className="w-full shrink-0 rounded-full bg-surface-container px-4 py-3 text-center font-label-sm text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-high sm:w-auto"
                  >
                    {saved ? "Saved" : data.cover.saveCta}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Stories We Love */}
        <section className="w-full bg-surface-container-low px-margin-sm py-20 lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-12">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="space-y-1">
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  {data.editorsPick.eyebrow}
                </span>
                <h2 className="font-headline-xl text-headline-xl text-on-surface">
                  {data.editorsPick.title}
                </h2>
              </div>
              <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
                {data.editorsPick.blurb}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3">
              {data.editorsPick.stories.map((story) => (
                <Link
                  key={story.title}
                  href={story.href}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm transition-all duration-300 hover:shadow-xl"
                >
                  <article className="flex h-full flex-col">
                    <div className="relative h-64 overflow-hidden bg-surface-container-high">
                      <div
                        className="h-full w-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                        style={{ backgroundImage: `url('${story.imageUrl}')` }}
                        role="img"
                        aria-label={story.imageAlt}
                      />
                      <span className="absolute top-4 left-4 rounded-full bg-inverse-surface/80 px-3 py-1 font-label-sm text-label-sm tracking-wider text-surface uppercase backdrop-blur-md">
                        {story.badge}
                      </span>
                    </div>
                    <div className="flex flex-grow flex-col justify-between space-y-4 p-6">
                      <div className="space-y-2">
                        <span
                          className={`font-label-sm text-label-sm font-bold tracking-wider uppercase ${
                            story.categoryTone === "primary-container"
                              ? "text-primary-container"
                              : "text-secondary"
                          }`}
                        >
                          {story.category}
                        </span>
                        <h3 className="font-headline-sm text-headline-sm leading-snug text-on-surface transition-colors group-hover:text-primary">
                          {story.title}
                        </h3>
                        <p className="line-clamp-3 font-body-md text-body-md text-on-surface-variant">
                          {story.excerpt}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-4 font-label-sm text-label-sm text-on-surface-variant">
                        <span>{story.author}</span>
                        <span className="flex items-center gap-1 font-semibold text-primary transition-transform group-hover:translate-x-1">
                          Read Article <Ms name="arrow_forward" className="text-[16px]" />
                        </span>
                      </div>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Disciplines */}
        <section className="w-full bg-surface px-margin-sm py-16 lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="font-headline-md text-headline-md text-on-surface">
                {data.disciplines.title}
              </h3>
              <span className="font-label-sm text-label-sm tracking-widest text-on-surface-variant uppercase">
                {data.disciplines.hubLabel}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
              {data.disciplines.tiles.map((tile) => (
                <Link
                  key={tile.title}
                  href={tile.href}
                  className={`group flex h-44 flex-col justify-between rounded-xl bg-surface-container-low p-5 shadow-sm transition-all hover:bg-surface-container hover:shadow-md ${
                    "wide" in tile && tile.wide ? "col-span-2 md:col-span-1" : ""
                  }`}
                >
                  <Ms
                    name={tile.icon}
                    className={`text-[28px] transition-transform group-hover:scale-110 ${
                      tile.iconTone === "secondary"
                        ? "text-secondary"
                        : tile.iconTone === "primary-container"
                          ? "text-primary-container"
                          : tile.iconTone === "tertiary"
                            ? "text-tertiary"
                            : "text-primary"
                    }`}
                  />
                  <div>
                    <h4 className="font-label-lg text-label-lg font-semibold text-on-surface transition-colors group-hover:text-primary">
                      {tile.title}
                    </h4>
                    <p className="mt-1 font-label-sm text-label-sm text-on-surface-variant">
                      {tile.meta}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Buying guides */}
        <section className="w-full bg-surface-container-lowest px-margin-sm py-20 lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-12">
            <div className="flex flex-col justify-between gap-6 pb-4 md:flex-row md:items-end">
              <div className="max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm font-bold tracking-widest text-secondary uppercase">
                  <Ms name="verified" className="text-[16px]" />
                  {data.guides.eyebrow}
                </span>
                <h2 className="font-headline-2xl text-headline-xl text-on-surface lg:text-headline-2xl">
                  {data.guides.title}
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant">{data.guides.blurb}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-label-md text-label-md text-on-surface-variant">Sort by:</span>
                <button
                  type="button"
                  className="flex items-center gap-1.5 rounded-full bg-surface-container px-4 py-2 font-label-sm text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
                >
                  <span>{data.guides.sortLabel}</span>
                  <Ms name="expand_more" className="text-[16px]" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {data.guides.cards.map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col justify-between space-y-6 rounded-2xl bg-surface p-7 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-3 py-1 font-label-sm text-label-sm font-semibold tracking-wider uppercase ${
                          card.badgeTone === "primary"
                            ? "bg-primary-fixed text-on-primary-fixed"
                            : card.badgeTone === "secondary"
                              ? "bg-secondary-fixed text-on-secondary-fixed"
                              : "bg-surface-container-highest text-on-surface"
                        }`}
                      >
                        {card.badge}
                      </span>
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {card.readTime}
                      </span>
                    </div>
                    <Link href={card.href}>
                      <h3 className="cursor-pointer font-headline-md text-headline-md leading-snug text-on-surface transition-colors hover:text-primary">
                        {card.title}
                      </h3>
                    </Link>
                    <p className="font-body-md text-body-md text-on-surface-variant">{card.body}</p>
                    <div className="flex items-center justify-between rounded-xl bg-surface-container-lowest p-3.5 font-label-sm text-label-sm text-on-surface">
                      <div className="flex items-center gap-2">
                        <Ms
                          name={card.metricIcon}
                          className={`text-[18px] ${
                            card.metricTone === "primary"
                              ? "text-primary"
                              : card.metricTone === "secondary"
                                ? "text-secondary"
                                : "text-on-surface"
                          }`}
                        />
                        <span className="font-medium">{card.metricLabel}</span>
                      </div>
                      <span
                        className={`font-bold ${
                          card.metricTone === "primary"
                            ? "text-primary"
                            : card.metricTone === "secondary"
                              ? "text-secondary"
                              : "text-on-surface"
                        }`}
                      >
                        {card.metricValue}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {card.verified}
                    </span>
                    <Link
                      href={card.href}
                      className="flex items-center gap-1 font-label-lg text-label-lg font-bold text-primary hover:underline"
                    >
                      Read Buying Guide <Ms name="arrow_forward" className="text-[16px]" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Spec decoder */}
        <section className="w-full bg-surface px-margin-sm py-20 lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-12">
            <div className="mx-auto max-w-2xl space-y-2 text-center">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                {data.decoder.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.decoder.title}</h2>
              <p className="font-body-md text-body-md text-on-surface-variant">{data.decoder.blurb}</p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
              {data.decoder.cards.map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col justify-between space-y-5 rounded-2xl bg-surface-container-lowest p-6 shadow-sm"
                >
                  <div className="space-y-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        card.iconTone === "primary"
                          ? "bg-primary-fixed text-primary"
                          : card.iconTone === "secondary"
                            ? "bg-secondary-fixed text-secondary"
                            : "bg-surface-container-high text-on-surface"
                      }`}
                    >
                      <Ms name={card.icon} className="text-[20px]" />
                    </div>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface">{card.title}</h4>
                    <p className="font-body-md text-body-md text-on-surface-variant">{card.body}</p>
                  </div>
                  {card.kind === "spectrum" ? (
                    <div className="space-y-2 rounded-xl bg-surface-container-low p-4">
                      <div className="flex justify-between font-label-sm text-label-sm text-on-surface-variant">
                        <span>Traffic Clatter (50Hz - 250Hz)</span>
                        <span className="font-bold text-primary">-32dB Reduction</span>
                      </div>
                      <svg
                        className="h-14 w-full text-primary"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 300 60"
                      >
                        <path
                          d="M 0 45 Q 40 10, 80 40 T 160 30 T 240 15 T 300 20"
                          strokeLinecap="round"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M 0 50 Q 50 48, 100 49 T 200 48 T 300 47"
                          opacity="0.4"
                          stroke="currentColor"
                          strokeDasharray="4 4"
                          strokeWidth="1.5"
                        />
                      </svg>
                      <div className="flex justify-between font-label-sm text-[11px] text-on-surface-variant">
                        <span>Raw Noise</span>
                        <span className="font-medium text-primary">With Algorithmic ANC</span>
                      </div>
                    </div>
                  ) : null}
                  {card.kind === "bars" ? (
                    <div className="space-y-3 rounded-xl bg-surface-container-low p-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between font-label-sm text-label-sm">
                          <span className="font-medium text-on-surface">LDAC (990 kbps)</span>
                          <span className="font-bold text-primary">High-Res</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                          <div className="h-full w-[95%] rounded-full bg-primary" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between font-label-sm text-label-sm">
                          <span className="font-medium text-on-surface-variant">
                            Standard AAC (256 kbps)
                          </span>
                          <span className="text-on-surface-variant">Compressed</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                          <div className="h-full w-[26%] rounded-full bg-outline-variant" />
                        </div>
                      </div>
                    </div>
                  ) : null}
                  {card.kind === "patina" ? (
                    <div className="flex items-center justify-between rounded-xl bg-surface-container-low p-4 text-center font-label-sm text-label-sm">
                      <div className="space-y-1">
                        <div className="mx-auto h-8 w-8 rounded-full bg-[#f0e3ce]" />
                        <span className="block text-on-surface-variant">Day 1</span>
                        <span className="text-[11px] text-outline">Raw Biscuit</span>
                      </div>
                      <span className="text-outline-variant">→</span>
                      <div className="space-y-1">
                        <div className="mx-auto h-8 w-8 rounded-full bg-[#c98e54]" />
                        <span className="block text-on-surface-variant">Year 2</span>
                        <span className="text-[11px] text-outline">Warm Honey</span>
                      </div>
                      <span className="text-outline-variant">→</span>
                      <div className="space-y-1">
                        <div className="mx-auto h-8 w-8 rounded-full bg-[#6a3c1c] shadow-sm" />
                        <span className="block font-bold text-secondary">Year 5</span>
                        <span className="text-[11px] font-semibold text-secondary">Rich Walnut</span>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Living edit break */}
        <section className="relative my-6 flex min-h-[520px] w-full items-center justify-center overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${data.livingEdit.imageUrl}')` }}
            role="img"
            aria-label={data.livingEdit.imageAlt}
          />
          <div className="absolute inset-0 bg-inverse-surface/65 backdrop-blur-[2px]" />
          <div className="relative z-10 mx-auto max-w-3xl space-y-6 px-margin-sm text-center text-inverse-on-surface">
            <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-fixed uppercase">
              {data.livingEdit.eyebrow}
            </span>
            <h2 className="font-headline-2xl text-headline-xl leading-tight sm:text-headline-2xl">
              {data.livingEdit.title}
            </h2>
            <p className="font-body-xl text-body-xl leading-relaxed text-tertiary-fixed">
              {data.livingEdit.body}
            </p>
            <div className="pt-4">
              <Link
                href={data.livingEdit.href}
                className="inline-flex items-center gap-2 rounded-full bg-surface px-8 py-3.5 font-label-lg text-label-lg font-semibold text-on-surface shadow-lg transition-transform hover:scale-105 hover:bg-surface-container"
              >
                <span>{data.livingEdit.cta}</span>
                <Ms name="arrow_forward" className="text-[18px]" />
              </Link>
            </div>
          </div>
        </section>

        {/* AI advisor */}
        <section className="w-full bg-surface px-margin-sm py-20 lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-8 rounded-3xl bg-primary-fixed/30 p-8 shadow-sm sm:p-12">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 font-label-sm text-label-sm font-semibold tracking-wider text-on-primary uppercase">
                  <Ms name="auto_awesome" className="text-[16px]" />
                  {data.ai.badge}
                </div>
                <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.ai.title}</h2>
              </div>
              <p className="max-w-sm font-body-md text-body-md text-on-surface-variant">{data.ai.blurb}</p>
            </div>
            <div className="space-y-3">
              <span className="font-label-sm text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
                {data.ai.suggestLabel}
              </span>
              <div className="flex flex-wrap gap-2.5">
                {data.ai.chips.map((chip) => (
                  <Link
                    key={chip}
                    href="/ai"
                    className="flex items-center gap-2 rounded-full bg-surface-container-lowest px-4 py-2 font-body-md text-body-md text-on-surface shadow-sm transition-colors hover:bg-primary-container hover:text-on-primary"
                  >
                    <Ms name="search" className="text-[16px] text-primary" />
                    <span>{chip}</span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="space-y-4 rounded-2xl bg-surface-container-lowest p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center gap-2 font-label-md text-label-md font-bold text-primary">
                  <Ms name="psychology" className="text-[18px]" />
                  <span>{data.ai.answerEyebrow}</span>
                </div>
                <span className="font-label-sm text-label-sm text-outline">{data.ai.latency}</span>
              </div>
              <p className="font-body-lg text-body-lg leading-relaxed text-on-surface">
                {data.ai.answerBeforeSony}
                <strong>{data.ai.answerSony}</strong>
                {data.ai.answerMid}
                <strong>{data.ai.answerBo}</strong>
                {data.ai.answerAfter}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-3 font-label-sm text-label-sm text-on-surface-variant">
                  <span>Sources:</span>
                  {data.ai.sources.map((s, i) => (
                    <span key={s.label} className="contents">
                      {i > 0 ? <span>·</span> : null}
                      <Link href={s.href} className="underline hover:text-primary">
                        {s.label}
                      </Link>
                    </span>
                  ))}
                </div>
                <Link
                  href={data.ai.matrixHref}
                  className="flex items-center gap-1 font-label-sm text-label-sm font-bold text-primary hover:underline"
                >
                  {data.ai.matrixCta} <Ms name="open_in_new" className="text-[16px]" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Newsletter */}
        <section className="w-full bg-surface-container-low px-margin-sm py-20 lg:px-margin">
          <div className="mx-auto max-w-2xl space-y-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-lowest text-primary shadow-sm">
              <Ms name="mark_email_read" className="text-[24px]" />
            </div>
            <div className="space-y-2">
              <h2 className="font-headline-xl text-headline-xl text-on-surface">
                {data.newsletter.title}
              </h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">{data.newsletter.body}</p>
            </div>
            <form
              className="flex flex-col gap-3 pt-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                setSubscribed(true);
              }}
            >
              <input
                type="email"
                required
                placeholder={data.newsletter.placeholder}
                className="flex-grow rounded-full bg-surface-container-lowest px-5 py-3.5 font-body-md text-body-md text-on-surface shadow-sm placeholder:text-on-surface-variant focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-primary-container px-8 py-3.5 font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary"
              >
                {subscribed ? "Requested" : data.newsletter.cta}
              </button>
            </form>
            <p className="font-label-sm text-label-sm text-on-surface-variant">
              {data.newsletter.finePrint}
            </p>
          </div>
        </section>

        {/* Assurance */}
        <section className="w-full bg-surface-container px-margin-sm py-8 lg:px-margin">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-6 text-on-surface md:grid-cols-4">
            {data.assurance.map((item) => (
              <div key={item.title} className="flex items-center gap-3">
                <Ms name={item.icon} className="text-[24px] text-primary" />
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm font-bold tracking-wider uppercase">
                    {item.title}
                  </span>
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    {item.subtitle}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
