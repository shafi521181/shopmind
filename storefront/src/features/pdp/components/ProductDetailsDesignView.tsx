"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/format-money";
import { productDetailsFixture as data } from "@/data/fixtures/product-details";

function Ms({
  name,
  className = "",
  style,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={`material-symbols-outlined ${className}`} style={style} aria-hidden data-ms={name} />
  );
}

function FilledStars({ count, half = false, size = "text-[18px]" }: { count: number; half?: boolean; size?: string }) {
  return (
    <div className="flex items-center text-amber-500">
      {Array.from({ length: count }).map((_, i) => (
        <Ms
          key={i}
          name="star"
          className={size}
          style={{ fontVariationSettings: "'FILL' 1" }}
        />
      ))}
      {half ? (
        <Ms name="star_half" className={size} style={{ fontVariationSettings: "'FILL' 1" }} />
      ) : null}
    </div>
  );
}

export function ProductDetailsDesignView() {
  const imageThumbs = useMemo(
    () => data.gallery.filter((g) => g.kind === "image"),
    [],
  );
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [colorId, setColorId] = useState(data.colors[0]?.id ?? "silver");
  const [suiteId, setSuiteId] = useState(data.suites[0]?.id ?? "studio");
  const [qty, setQty] = useState(1);

  const activeGallery = imageThumbs[galleryIndex] ?? imageThumbs[0];
  const activeColor = data.colors.find((c) => c.id === colorId) ?? data.colors[0];
  const stageSrc = galleryIndex === 0 ? data.stageImageUrl : (activeGallery?.imageUrl ?? data.stageImageUrl);
  const stageAlt = galleryIndex === 0 ? data.stageImageAlt : (activeGallery?.imageAlt ?? data.stageImageAlt);
  const counter = activeGallery?.id ?? "01";
  const galleryTitle =
    galleryIndex === 0 ? "Sculptural Profile" : (activeGallery?.label ?? "Sculptural Profile");

  const lineTotal = data.price * qty;
  const suiteExtra = suiteId === "executive" ? 4200 : 0;
  const bagTotal = lineTotal + suiteExtra;

  function adjustQty(delta: number) {
    setQty((q) => Math.min(5, Math.max(1, q + delta)));
  }

  function prevGallery() {
    setGalleryIndex((i) => (i - 1 + imageThumbs.length) % imageThumbs.length);
  }

  function nextGallery() {
    setGalleryIndex((i) => (i + 1) % imageThumbs.length);
  }

  return (
    <main className="w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* SUITE BREADCRUMB & VAULT CONTEXT */}
        <section className="w-full bg-surface-container-low/70 py-space-sm">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-space-sm px-margin-sm font-label-md text-label-md md:flex-row md:items-center lg:px-margin">
            <nav className="flex flex-wrap items-center gap-2 text-on-surface-variant">
              {data.breadcrumbs.map((crumb, i) => (
                <span key={crumb.label} className="contents">
                  {i > 0 ? <span className="opacity-30">/</span> : null}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-primary">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-on-surface">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
            <div className="flex items-center gap-space-sm self-start rounded-full bg-surface-container-lowest px-3 py-1.5 shadow-sm md:self-auto">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                {data.vaultStatus}
              </span>
            </div>
          </div>
        </section>

        {/* CINEMATIC PRODUCT HERO */}
        <section className="w-full py-space-md lg:py-space-xl">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-start gap-gutter px-margin-sm lg:grid-cols-12 lg:gap-space-xl lg:px-margin">
            {/* Gallery */}
            <div className="relative flex flex-col gap-space-md md:flex-row lg:col-span-7">
              <div
                id="hero-thumbs"
                className="order-2 flex shrink-0 gap-space-sm overflow-x-auto pb-2 md:order-1 md:flex-col md:overflow-visible md:pb-0"
              >
                {data.gallery.map((item) => {
                  if (item.kind === "reel") {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-label="Play 4K reel"
                        className="group relative flex h-20 w-16 flex-col items-center justify-center overflow-hidden rounded-lg bg-inverse-surface/80 text-inverse-on-surface shadow-sm transition-all hover:bg-inverse-surface focus:outline-none"
                      >
                        <Ms name="play_circle" className="text-[20px] text-secondary" />
                        <span className="mt-1 font-label-sm text-[10px] font-semibold uppercase tracking-tighter text-inverse-on-surface">
                          4K Reel
                        </span>
                      </button>
                    );
                  }
                  const imageIdx = imageThumbs.findIndex((g) => g.id === item.id);
                  const active = imageIdx === galleryIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`View gallery image ${item.id}`}
                      aria-current={active ? "true" : undefined}
                      onClick={() => setGalleryIndex(imageIdx)}
                      className={`group relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-container-high shadow-sm transition-all focus:outline-none ${
                        active
                          ? "ring-2 ring-primary-container"
                          : "opacity-60 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                      <span className="absolute right-1 bottom-1 rounded bg-surface/90 px-1 font-label-sm text-[10px] text-on-surface/90">
                        {item.id}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="group relative order-1 flex aspect-[4/5] flex-1 items-center justify-center overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm md:order-2">
                <Image
                  src={stageSrc}
                  alt={stageAlt}
                  fill
                  priority
                  className="object-contain p-8 transition-transform duration-700 ease-out group-hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                />
                <div className="absolute top-4 left-4 flex items-center gap-space-xs rounded-full bg-surface/80 px-3 py-1.5 shadow-sm backdrop-blur-md">
                  <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Curated Piece No.
                  </span>
                  <span className="font-label-sm text-label-sm font-bold text-primary">
                    {data.curatedPieceNo}
                  </span>
                </div>
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Expand view"
                    title="Expand View"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-surface/80 text-on-surface shadow-sm backdrop-blur-md transition-all hover:bg-surface"
                  >
                    <Ms name="fullscreen" className="text-[20px]" />
                  </button>
                  <button
                    type="button"
                    aria-label="Save to vault"
                    title="Save to Vault"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-surface/80 text-on-surface shadow-sm backdrop-blur-md transition-all hover:text-error"
                  >
                    <Ms name="favorite_border" className="text-[20px]" />
                  </button>
                </div>
                <div className="pointer-events-none absolute inset-x-6 bottom-6 flex items-center justify-between">
                  <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-surface/85 px-4 py-1.5 font-label-sm text-label-sm font-medium text-on-surface shadow-sm backdrop-blur-md">
                    <span className="font-bold text-primary">{counter}</span>
                    <span className="opacity-40">/</span>
                    <span className="text-on-surface-variant">06</span>
                    <span className="mx-1 opacity-20">|</span>
                    <span className="font-normal text-on-surface-variant">{galleryTitle}</span>
                  </div>
                  <div className="pointer-events-auto flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous gallery image"
                      onClick={prevGallery}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/85 text-on-surface shadow-sm backdrop-blur-md transition-all hover:bg-surface"
                    >
                      <Ms name="arrow_back" className="text-[18px]" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next gallery image"
                      onClick={nextGallery}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/85 text-on-surface shadow-sm backdrop-blur-md transition-all hover:bg-surface"
                    >
                      <Ms name="arrow_forward" className="text-[18px]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Purchase panel */}
            <div className="flex flex-col space-y-space-md lg:col-span-5">
              <div>
                <div className="mb-space-xs flex items-center justify-between">
                  <span className="flex items-center gap-1 font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary-container">
                    <Ms name="verified" className="text-[16px]" />
                    {data.brandLine}
                  </span>
                  <span className="rounded-full bg-secondary-fixed px-2.5 py-0.5 font-label-sm text-[11px] font-bold uppercase tracking-wider text-on-secondary-fixed">
                    {data.stockBadge}
                  </span>
                </div>
                <h1 className="font-headline-xl text-headline-xl leading-tight font-medium tracking-tight text-on-surface">
                  {data.title}
                </h1>
                <p className="mt-2 font-body-md text-body-md text-on-surface-variant italic">
                  {data.tagline}
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-xl bg-surface-container-low px-4 py-2">
                <FilledStars count={4} half />
                <span className="font-label-md text-label-md font-bold text-on-surface">
                  {data.rating.toFixed(1)}
                </span>
                <span className="font-body-md text-body-md text-outline">•</span>
                <a
                  href="#reviews"
                  className="font-label-md text-label-md text-primary hover:underline"
                >
                  {data.reviewCountLabel}
                </a>
                <span className="ml-auto rounded bg-surface-container-lowest px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">
                  {data.satisfaction}
                </span>
              </div>

              <div className="flex flex-col gap-space-xs rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
                <div className="flex flex-wrap items-baseline gap-space-sm">
                  <span className="font-price-display text-3xl font-extrabold text-on-surface">
                    {formatMoney({ amount: data.price })}
                  </span>
                  <span className="font-price-display text-lg text-outline line-through">
                    {formatMoney({ amount: data.compareAt })}
                  </span>
                  <span className="rounded-full bg-secondary-fixed px-2.5 py-1 font-label-sm text-label-sm font-bold tracking-wide text-on-secondary-fixed">
                    {data.savingsLabel}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-label-sm text-label-sm text-on-surface-variant">
                  <Ms name="schedule" className="text-[16px] text-emerald-600" />
                  <span>
                    {data.deliveryHintPrefix}{" "}
                    <strong className="text-on-surface">{data.deliveryHintStrong}</strong>{" "}
                    {data.deliveryHintSuffix}
                  </span>
                </div>
              </div>

              <div className="space-y-space-md pt-space-xs">
                <div>
                  <div className="mb-space-xs flex items-center justify-between">
                    <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-on-surface">
                      Acoustic Hue
                    </span>
                    <span className="font-label-md text-label-md text-on-surface-variant">
                      {activeColor?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-space-sm">
                    {data.colors.map((color) => (
                      <button
                        key={color.id}
                        type="button"
                        aria-label={`Select color ${color.name}`}
                        aria-pressed={colorId === color.id}
                        onClick={() => setColorId(color.id)}
                        className={`group relative rounded-full p-1 transition-all ${
                          colorId === color.id ? "ring-2 ring-primary-container" : ""
                        }`}
                      >
                        <span
                          className="block h-9 w-9 rounded-full shadow-inner"
                          style={{ backgroundColor: color.hex }}
                          aria-hidden
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-space-xs block font-label-md text-label-md font-bold uppercase tracking-wider text-on-surface">
                    Suite Configuration
                  </span>
                  <div className="grid grid-cols-2 gap-space-sm">
                    {data.suites.map((suite) => {
                      const checked = suiteId === suite.id;
                      return (
                        <label
                          key={suite.id}
                          className={`relative flex cursor-pointer flex-col rounded-xl bg-surface-container-low p-3 transition-all ${
                            checked
                              ? "bg-primary-fixed/30 ring-2 ring-primary-container"
                              : ""
                          }`}
                        >
                          <input
                            className="sr-only"
                            type="radio"
                            name="suite_edition"
                            value={suite.id}
                            checked={checked}
                            onChange={() => setSuiteId(suite.id)}
                          />
                          <span className="font-label-md text-label-md font-bold text-on-surface">
                            {suite.title}
                          </span>
                          <span className="mt-0.5 font-label-sm text-label-sm text-on-surface-variant">
                            {suite.description}
                          </span>
                          <span
                            className={`mt-2 font-label-sm text-label-sm font-semibold ${
                              suite.id === "executive" ? "text-secondary" : "text-primary"
                            }`}
                          >
                            {suite.priceLabel}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-space-sm pt-space-sm">
                <div className="flex items-center gap-space-sm">
                  <div className="flex items-center rounded-full bg-surface-container-lowest p-1 shadow-sm">
                    <button
                      type="button"
                      onClick={() => adjustQty(-1)}
                      aria-label="Decrease quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-high"
                    >
                      <Ms name="remove" className="text-[18px]" />
                    </button>
                    <span className="w-8 text-center font-label-lg text-label-lg font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => adjustQty(1)}
                      aria-label="Increase quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container-high"
                    >
                      <Ms name="add" className="text-[18px]" />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-on-surface font-label-lg text-label-lg text-inverse-on-surface shadow-md transition-all hover:bg-inverse-surface active:scale-[0.99]"
                  >
                    <Ms name="shopping_bag" className="text-[20px]" />
                    <span>ADD TO BAG • {formatMoney({ amount: bagTotal })}</span>
                  </button>
                </div>
                <div className="flex items-center gap-space-sm">
                  <button
                    type="button"
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary-container font-label-md text-label-md text-on-primary shadow-sm transition-all hover:bg-primary"
                  >
                    <Ms name="bolt" className="text-[18px]" />
                    <span>INSTANT ESCROW CHECKOUT</span>
                  </button>
                  <button
                    type="button"
                    className="flex h-11 items-center gap-1.5 rounded-full bg-surface-container-lowest px-4 font-label-md text-label-md text-on-surface shadow-sm transition-all hover:bg-surface-container"
                  >
                    <Ms name="card_giftcard" className="text-[18px] text-secondary" />
                    <span>Bespoke Gifting</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-space-xs font-label-sm text-[11px] text-on-surface-variant md:grid-cols-4">
                {data.trustMini.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-1.5 rounded-lg bg-surface-container-lowest p-2"
                  >
                    <Ms
                      name={item.icon}
                      className={`text-[16px] ${
                        item.accent === "secondary"
                          ? "text-secondary-container"
                          : "text-primary-container"
                      }`}
                    />
                    <span>
                      {item.icon === "sell" ? (
                        <>
                          Code: <strong>LUMIEREAUDIO</strong>
                        </>
                      ) : (
                        item.label
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ESSENCE */}
        <section className="w-full bg-surface-container-low py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="grid grid-cols-1 items-center gap-space-xl lg:grid-cols-12">
              <div className="space-y-space-md lg:col-span-5">
                <div className="inline-flex items-center gap-2 font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                  <span className="h-[1.5px] w-6 bg-primary" />
                  {data.essence.eyebrow}
                </div>
                <h2 className="font-headline-2xl text-headline-2xl leading-tight text-on-surface">
                  {data.essence.title}
                </h2>
                <p className="font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
                  {data.essence.lead}
                </p>
                <p className="font-body-md text-body-md leading-relaxed text-outline">
                  {data.essence.body}
                </p>
                <div className="flex items-center gap-space-lg pt-space-sm">
                  {data.essence.stats.map((stat, i) => (
                    <div key={stat.label} className="contents">
                      {i > 0 ? <div className="h-10 w-px bg-outline-variant" /> : null}
                      <div>
                        <div className="font-headline-lg text-headline-lg font-bold text-on-surface">
                          {stat.value}
                        </div>
                        <div className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                          {stat.label}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative lg:col-span-7">
                <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-surface-container-highest shadow-xl">
                  <Image
                    src={data.essence.imageUrl}
                    alt={data.essence.imageAlt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                  />
                </div>
                <div className="absolute -bottom-6 -left-4 max-w-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-xl lg:left-8">
                  <p className="font-headline-sm text-headline-sm text-on-surface italic">
                    {data.essence.quote}
                  </p>
                  <span className="mt-2 block font-label-sm text-label-sm uppercase tracking-widest text-outline">
                    {data.essence.quoteBy}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="w-full py-space-xl">
          <div className="mx-auto max-w-[1440px] space-y-space-lg px-margin-sm lg:px-margin">
            <div>
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                {data.features.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                {data.features.title}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-gutter lg:grid-cols-12">
              <div className="relative flex min-h-[460px] flex-col justify-between overflow-hidden rounded-3xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-8">
                <div className="relative z-10 max-w-md">
                  <span className="rounded-full bg-primary-fixed px-3 py-1 font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-primary-fixed">
                    {data.features.primary.badge}
                  </span>
                  <h3 className="mt-4 font-headline-lg text-headline-lg font-semibold text-on-surface">
                    {data.features.primary.title}
                  </h3>
                  <p className="mt-2 font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                    {data.features.primary.body}
                  </p>
                </div>
                <div className="relative z-10 mt-8 flex flex-wrap items-center gap-space-md">
                  {data.features.primary.chips.map((chip) => (
                    <div
                      key={chip.label}
                      className="flex items-center gap-2 rounded-full bg-surface-container px-3 py-1.5 font-label-sm text-label-sm text-on-surface"
                    >
                      <Ms name={chip.icon} className="text-[18px] text-primary" />
                      <span>{chip.label}</span>
                    </div>
                  ))}
                </div>
                <div className="pointer-events-none absolute top-0 right-0 bottom-0 hidden w-1/2 opacity-90 md:block">
                  <Image
                    src={data.features.primary.imageUrl}
                    alt={data.features.primary.imageAlt}
                    fill
                    className="object-cover"
                    sizes="40vw"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-gutter lg:col-span-4">
                {data.features.secondary.map((card) => (
                  <div
                    key={card.title}
                    className="flex flex-1 flex-col justify-between rounded-3xl bg-surface-container-lowest p-space-md shadow-sm"
                  >
                    <div>
                      <div
                        className={`mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface-container ${
                          card.iconTone === "secondary" ? "text-secondary" : "text-primary"
                        }`}
                      >
                        <Ms name={card.icon} className="text-[20px]" />
                      </div>
                      <h4 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                        {card.title}
                      </h4>
                      <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
                        {card.body}
                      </p>
                    </div>
                    <div
                      className={`mt-4 border-t border-surface-container pt-3 font-label-sm text-label-sm font-bold ${
                        card.footerTone === "secondary" ? "text-secondary" : "text-primary"
                      }`}
                    >
                      {card.footer}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FILM */}
        <section className="relative w-full overflow-hidden bg-inverse-surface py-space-xl text-inverse-on-surface">
          <div className="mx-auto max-w-[1440px] space-y-space-md px-margin-sm lg:px-margin">
            <div className="flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary-fixed">
                  {data.film.eyebrow}
                </span>
                <h2 className="mt-1 font-headline-xl text-headline-xl text-inverse-on-surface">
                  {data.film.title}
                </h2>
              </div>
              <div className="flex items-center gap-3 font-label-sm text-label-sm text-surface-dim">
                <span className="rounded-full bg-surface-container/20 px-3 py-1">{data.film.tags[0]}</span>
                <span className="rounded-full bg-surface-container/20 px-3 py-1">{data.film.tags[1]}</span>
                <span className="rounded-full bg-primary-container px-3 py-1 text-on-primary">
                  {data.film.tags[2]}
                </span>
              </div>
            </div>
            <div className="group relative flex aspect-video cursor-pointer items-center justify-center overflow-hidden rounded-3xl bg-black shadow-2xl md:aspect-[21/9]">
              <Image
                src={data.film.imageUrl}
                alt={data.film.imageAlt}
                fill
                className="object-cover opacity-75 transition-transform duration-700 group-hover:scale-[1.02]"
                sizes="100vw"
              />
              <button
                type="button"
                aria-label="Play product film"
                className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-surface/90 text-on-surface shadow-2xl transition-transform group-hover:scale-110"
              >
                <Ms name="play_arrow" className="ml-1 text-[36px]" />
              </button>
              <div className="pointer-events-none absolute inset-x-8 bottom-6 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="h-3 w-1 animate-bounce rounded-full bg-secondary-container" />
                  <span className="h-6 w-1 animate-bounce rounded-full bg-secondary-container [animation-delay:0.1s]" />
                  <span className="h-8 w-1 animate-bounce rounded-full bg-secondary-container [animation-delay:0.2s]" />
                  <span className="h-4 w-1 animate-bounce rounded-full bg-secondary-container [animation-delay:0.3s]" />
                  <span className="h-7 w-1 animate-bounce rounded-full bg-secondary-container [animation-delay:0.15s]" />
                  <span className="h-2 w-1 animate-bounce rounded-full bg-secondary-container [animation-delay:0.25s]" />
                </div>
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-surface-dim">
                  {data.film.waveformLabel}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* AI */}
        <section className="w-full bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="rounded-3xl border-l-4 border-primary-container bg-surface-container-lowest p-space-md shadow-md lg:p-space-xl">
              <div className="grid grid-cols-1 items-start gap-space-xl lg:grid-cols-12">
                <div className="space-y-space-md lg:col-span-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 font-label-sm text-label-sm font-bold uppercase tracking-wider text-on-primary-fixed">
                      <Ms name="arrow_back_ios_new" className="text-[16px]" />
                      {data.ai.eyebrow}
                    </span>
                    <h2 className="mt-3 font-headline-xl text-headline-xl text-on-surface">
                      {data.ai.title}
                    </h2>
                    <p className="mt-2 font-body-lg text-body-lg text-on-surface-variant">
                      {data.ai.description}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-outline">
                      Inquire with 1-Click:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {data.ai.prompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          className="rounded-xl bg-primary-fixed/40 px-3.5 py-2 text-left font-label-sm text-label-sm text-on-primary-fixed-variant transition-colors hover:bg-primary-fixed hover:text-on-primary-fixed"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-space-md rounded-2xl bg-surface-container-low p-space-md shadow-sm lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-surface-container pb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container font-bold text-on-primary">
                        <Ms name="psychology" className="text-[18px]" />
                      </div>
                      <div>
                        <div className="font-label-md text-label-md font-bold text-on-surface">
                          {data.ai.advisorTitle}
                        </div>
                        <div className="font-label-sm text-label-sm text-on-surface-variant">
                          {data.ai.advisorSubtitle}
                        </div>
                      </div>
                    </div>
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-label-sm text-label-sm font-semibold text-emerald-800">
                      {data.ai.confidence}
                    </span>
                  </div>
                  <div className="space-y-3 font-body-md text-body-md text-on-surface">
                    <div className="rounded-xl bg-surface-container-lowest p-3">
                      <p className="font-medium leading-relaxed text-on-surface">{data.ai.answer}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                      {data.ai.metrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="rounded-xl bg-surface-container-lowest p-3"
                        >
                          <div
                            className={`font-headline-sm text-headline-sm font-bold ${
                              metric.tone === "secondary"
                                ? "text-secondary"
                                : metric.tone === "emerald"
                                  ? "text-emerald-700"
                                  : "text-primary"
                            }`}
                          >
                            {metric.value}
                          </div>
                          <div className="mt-1 font-label-sm text-label-sm uppercase text-on-surface-variant">
                            {metric.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-label-sm text-label-sm text-on-surface-variant">
                      {data.ai.dacNote}
                    </span>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md text-on-primary transition-colors hover:bg-primary"
                    >
                      <Ms name="add_shopping_cart" className="text-[16px]" />
                      <span>{data.ai.cta}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SPECS */}
        <section className="w-full bg-surface-container-low/50 py-space-xl">
          <div className="mx-auto max-w-[1440px] space-y-space-lg px-margin-sm lg:px-margin">
            <div className="mx-auto max-w-xl text-center">
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                {data.specs.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                {data.specs.title}
              </h2>
            </div>
            <div className="rounded-3xl bg-surface-container-lowest p-space-md shadow-sm lg:p-space-lg">
              <div className="grid grid-cols-1 gap-space-xl md:grid-cols-2">
                {[0, 1].map((col) => (
                  <div key={col} className="space-y-space-md">
                    {data.specs.groups.slice(col * 2, col * 2 + 2).map((group) => (
                      <div key={group.heading}>
                        <h3 className="border-b border-surface-container pb-2 font-label-lg text-label-lg font-bold uppercase tracking-wider text-primary">
                          {group.heading}
                        </h3>
                        <dl className="divide-y divide-surface-container">
                          {group.rows.map((row) => (
                            <div key={row.dt} className="flex justify-between py-3">
                              <dt className="font-body-md text-body-md text-on-surface-variant">
                                {row.dt}
                              </dt>
                              <dd className="text-right font-label-md text-label-md font-semibold text-on-surface">
                                {row.dd}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* COMPARE */}
        <section className="w-full py-space-xl">
          <div className="mx-auto max-w-[1440px] space-y-space-lg px-margin-sm lg:px-margin">
            <div>
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                {data.compare.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                {data.compare.title}
              </h2>
            </div>
            <div className="overflow-x-auto pb-4">
              <div className="grid min-w-[800px] grid-cols-4 gap-gutter rounded-3xl bg-surface-container-lowest p-space-lg shadow-sm">
                <div className="flex flex-col justify-end space-y-4 border-r border-surface-container pr-4 font-label-md text-label-md text-on-surface-variant">
                  <div className="flex h-44 flex-col justify-end pb-4">
                    <span className="font-bold uppercase tracking-wider text-on-surface">
                      Acoustic Model
                    </span>
                  </div>
                  {data.compare.metrics.map((metric) => (
                    <div
                      key={metric}
                      className={`py-2 ${metric === "AI Curator Verdict" ? "font-bold text-on-surface" : ""}`}
                    >
                      {metric}
                    </div>
                  ))}
                </div>
                {data.compare.columns.map((col) => (
                  <div
                    key={col.name}
                    className={`relative flex flex-col space-y-4 rounded-2xl p-space-md ${
                      col.winner ? "bg-primary-fixed/20" : ""
                    }`}
                  >
                    {col.winner ? (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary-container px-3 py-0.5 font-label-sm text-[10px] font-bold uppercase text-on-primary">
                        Atelier Winner
                      </span>
                    ) : null}
                    <div className="flex h-36 flex-col items-center justify-center text-center">
                      <div className="relative h-24 w-full">
                        <Image
                          src={col.imageUrl}
                          alt={col.imageAlt}
                          fill
                          className="object-contain"
                          sizes="160px"
                        />
                      </div>
                      <div className="mt-2 font-label-lg text-label-lg font-bold text-on-surface">
                        {col.name}
                      </div>
                    </div>
                    {col.cells.map((cell, i) => (
                      <div key={`${col.name}-${i}`} className={`py-2 ${cell.className}`}>
                        {cell.text}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* REVIEWS */}
        <section className="w-full bg-surface-container-low/40 py-space-xl" id="reviews">
          <div className="mx-auto max-w-[1440px] space-y-space-lg px-margin-sm lg:px-margin">
            <div>
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                {data.reviews.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                {data.reviews.title}
              </h2>
            </div>
            <div className="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12 lg:gap-space-xl">
              <div className="space-y-space-md rounded-3xl bg-surface-container-lowest p-space-md shadow-sm lg:col-span-4">
                <div className="border-b border-surface-container pb-space-sm text-center">
                  <div className="font-price-display text-5xl font-extrabold text-on-surface">
                    {data.reviews.score}
                  </div>
                  <div className="my-2 flex items-center justify-center gap-1">
                    <FilledStars count={4} half size="text-[20px]" />
                  </div>
                  <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                    {data.reviews.basedOn}
                  </p>
                </div>
                <div className="space-y-2 font-label-sm text-label-sm">
                  {data.reviews.distribution.map((row) => (
                    <div key={row.label} className="flex items-center gap-2">
                      <span className="w-8 text-on-surface-variant">{row.label}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                        <div
                          className="h-full rounded-full bg-primary-container"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-semibold">{row.pct}%</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 rounded-2xl bg-primary-fixed/20 p-space-sm">
                  <div className="flex items-center gap-1.5 font-label-sm text-label-sm font-bold text-primary">
                    <Ms name="neurology" className="text-[16px]" />
                    <span>AI Review Synthesis</span>
                  </div>
                  <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                    {data.reviews.synthesis}
                  </p>
                </div>
              </div>
              <div className="space-y-space-md lg:col-span-8">
                {data.reviews.items.map((review) => (
                  <div
                    key={review.name}
                    className="space-y-3 rounded-2xl bg-surface-container-lowest p-space-md shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-label-lg text-label-lg font-bold text-on-surface">
                          {review.name}
                        </span>
                        <span className="block font-label-sm text-label-sm text-outline">
                          {review.meta}
                        </span>
                      </div>
                      <FilledStars count={review.stars} />
                    </div>
                    <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                      {review.body}
                    </p>
                    <div className="flex items-center gap-2 pt-1 font-label-sm text-[11px] text-outline">
                      <span className="rounded bg-surface-container px-2 py-0.5">
                        {review.variant}
                      </span>
                      <span>{review.when}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* BUNDLE */}
        <section className="w-full py-space-xl">
          <div className="mx-auto max-w-[1440px] space-y-space-md px-margin-sm lg:px-margin">
            <div>
              <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                {data.bundle.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                {data.bundle.title}
              </h2>
            </div>
            <div className="flex flex-col items-center justify-between gap-space-lg rounded-3xl bg-surface-container-lowest p-space-md shadow-sm lg:flex-row lg:p-space-lg">
              <div className="flex flex-1 flex-wrap items-center gap-space-md">
                {data.bundle.items.map((item, i) => (
                  <div key={item.title} className="contents">
                    {i > 0 ? (
                      <span className="text-lg font-bold text-on-surface-variant">+</span>
                    ) : null}
                    <div className="flex items-center gap-3">
                      <div className="relative h-20 w-20 rounded-xl bg-surface-container-low p-2">
                        <Image
                          src={item.imageUrl}
                          alt={item.imageAlt}
                          fill
                          className="object-contain p-2"
                          sizes="80px"
                        />
                      </div>
                      <div>
                        <div className="font-label-md text-label-md font-bold text-on-surface">
                          {item.title}
                        </div>
                        <div className="font-price-display text-sm font-semibold text-outline">
                          {item.priceLabel}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex w-full shrink-0 flex-col justify-between space-y-space-sm rounded-2xl bg-surface-container-low p-space-md lg:w-80">
                <div>
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
                    Bundle Trio Total
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-price-display text-2xl font-extrabold text-on-surface">
                      {data.bundle.total}
                    </span>
                    <span className="font-price-display text-sm text-outline line-through">
                      {data.bundle.compareAt}
                    </span>
                  </div>
                  <span className="font-label-sm text-label-sm font-bold text-emerald-700">
                    {data.bundle.savings}
                  </span>
                </div>
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-container py-3 font-label-md text-label-md font-semibold text-on-primary shadow-md transition-all hover:bg-primary"
                >
                  <Ms name="shopping_cart_checkout" className="text-[18px]" />
                  <span>{data.bundle.cta}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* RELATED */}
        <section className="w-full bg-surface-container-low/30 py-space-xl">
          <div className="mx-auto max-w-[1440px] space-y-space-md px-margin-sm lg:px-margin">
            <div className="flex items-end justify-between">
              <div>
                <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
                  {data.related.eyebrow}
                </span>
                <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                  {data.related.title}
                </h2>
              </div>
              <Link
                href="/categories/electronics"
                className="hidden items-center gap-1 font-label-md text-label-md font-bold text-primary hover:underline md:inline-flex"
              >
                {data.related.cta}
                <Ms name="north_east" className="text-[16px]" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
              {data.related.items.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-sm shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="relative mb-3 aspect-square overflow-hidden rounded-xl bg-surface-container-low">
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, 25vw"
                    />
                    <span
                      className={`absolute top-2 left-2 rounded-full px-2 py-0.5 font-label-sm text-[10px] uppercase ${
                        item.badgeTone === "primary"
                          ? "bg-primary-container text-on-primary"
                          : item.badgeTone === "secondary"
                            ? "bg-secondary-container text-on-secondary-container"
                            : "bg-on-surface text-inverse-on-surface"
                      }`}
                    >
                      {item.badge}
                    </span>
                  </div>
                  <div>
                    <span className="font-label-sm text-label-sm text-outline">{item.brand}</span>
                    <h4 className="mt-0.5 font-label-lg text-label-lg font-bold text-on-surface">
                      {item.title}
                    </h4>
                    <div className="mt-2 font-price-display text-base font-bold text-on-surface">
                      {item.priceLabel}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* TRUST */}
        <section className="w-full border-t border-surface-container-highest bg-surface-container py-space-lg">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-space-md px-margin-sm md:grid-cols-4 lg:px-margin">
            {data.trustStrip.map((item) => (
              <div key={item.title} className="flex items-center gap-space-sm">
                <Ms name={item.icon} className="text-2xl text-primary-container" />
                <div>
                  <div className="font-label-md text-label-md font-bold text-on-surface">
                    {item.title}
                  </div>
                  <div className="font-label-sm text-label-sm text-on-surface-variant">
                    {item.subtitle}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
