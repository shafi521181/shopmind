"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  compareDesignFixture as data,
  type CompareSpecCell,
} from "@/data/fixtures/compare-design";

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
      aria-hidden
     data-ms={name} />
  );
}

function cellClasses(cell: CompareSpecCell) {
  if (cell.tone === "primary") return "font-semibold text-primary";
  if (cell.tone === "emerald") return "font-semibold text-emerald-700";
  if (cell.tone === "secondary") return "font-semibold text-secondary-container";
  return "";
}

function answerFor(query: string) {
  const q = query.toLowerCase();
  if (q.includes("zoom") || q.includes("mic")) {
    return (
      <>
        <strong>Sony WH-1000XM5</strong> possesses the most effective precision voice pickup
        algorithm with 4 beamforming mics trained on 500 million voice samples. It filters horn
        honks and rickshaw bells with greater clarity than the Px7 S2e during moving commutes.
      </>
    );
  }
  if (q.includes("humid") || q.includes("monsoon")) {
    return (
      <>
        The <strong>Sennheiser Accentum</strong> synthetic leatherette resists moisture absorption
        best during muggy 90%+ Dhaka monsoon days. For the <strong>B&W Px7 S2e</strong>, we recommend
        monthly wipe-downs with the provided atelier conditioner to protect the genuine Nappa
        headband.
      </>
    );
  }
  if (q.includes("worth") || q.includes("premium")) {
    return (
      <>
        The ৳6,600 difference for the <strong>Bowers & Wilkins Px7 S2e</strong> pays directly into
        cast-aluminum mechanical hinges, real lambskin leather, and wider acoustic headroom
        (instrumental separation). However, if your primary usage is daily office commutes with high
        background noise, the <strong>Sony WH-1000XM5</strong> remains the smarter, more comfortable
        daily utility.
      </>
    );
  }
  return (
    <>
      Based on your inquiry: For pure emotional acoustic listening, select the{" "}
      <strong>B&W Px7 S2e</strong>. For the absolute silence on Dhaka streets and express zoom calls,
      select the <strong>Sony WH-1000XM5</strong>. For maximum battery freedom at under ৳20k, the{" "}
      <strong>Sennheiser Accentum</strong> is unbeatable.
    </>
  );
}

export function CompareDesignView() {
  const [diffOnly, setDiffOnly] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<ReactNode>(null);
  const [removed, setRemoved] = useState<Record<string, boolean>>({});

  const visibleProducts = useMemo(
    () => data.products.filter((p) => !removed[p.id]),
    [removed],
  );

  function consult(query?: string) {
    const val = (query ?? prompt).trim();
    if (!val) return;
    setPrompt(val);
    setAiOpen(true);
    setAiLoading(true);
    setAiAnswer(null);
    window.setTimeout(() => {
      setAiAnswer(answerFor(val));
      setAiLoading(false);
    }, 550);
  }

  return (
    <main className="min-h-screen w-full bg-surface">
      <div className="flex w-full flex-col">
        <div className="relative mx-auto w-full max-w-[1440px] px-margin-sm pb-space-xl lg:px-margin">
          <div className="pointer-events-none absolute -top-12 left-1/4 -z-10 h-96 w-96 rounded-full bg-primary-fixed/30 blur-3xl" />
          <div className="pointer-events-none absolute top-48 right-12 -z-10 h-80 w-80 rounded-full bg-secondary-fixed/20 blur-3xl" />

          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 pt-space-lg pb-space-sm font-label-md text-label-md text-on-surface-variant/80">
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
          </nav>

          {/* Header */}
          <header className="mt-space-md mb-space-xl flex flex-col justify-between gap-space-lg lg:flex-row lg:items-end">
            <div className="max-w-3xl space-y-space-xs">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary-fixed/50 px-3 py-1 font-label-sm text-label-sm tracking-wider text-primary-container uppercase">
                <Ms name="auto_awesome" className="text-[15px]" filled />
                {data.header.badge}
              </div>
              <h1 className="font-headline-2xl text-headline-2xl leading-none tracking-tight text-on-surface">
                {data.header.title}
              </h1>
              <p className="max-w-2xl pt-1 font-body-xl text-body-xl text-on-surface-variant">
                {data.header.body}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-space-sm">
              <button
                type="button"
                onClick={() => setDiffOnly((v) => !v)}
                className={`flex items-center gap-2 rounded-full px-space-md py-2 font-label-md text-label-md shadow-sm transition-all ${
                  diffOnly
                    ? "bg-primary-fixed text-primary-container"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${diffOnly ? "bg-primary" : "bg-outline-variant"}`}
                />
                <span>
                  {diffOnly ? "Showing Differences Only" : "Highlight Differences Only"}
                </span>
              </button>
              <button
                type="button"
                title="Export Spec Sheet"
                className="flex items-center justify-center rounded-full bg-surface-container-lowest p-2.5 text-on-surface shadow-sm transition-all hover:bg-surface-container hover:text-primary"
              >
                <Ms name="picture_as_pdf" className="text-[20px]" />
              </button>
              <button
                type="button"
                title="Share Comparison"
                className="flex items-center justify-center rounded-full bg-surface-container-lowest p-2.5 text-on-surface shadow-sm transition-all hover:bg-surface-container hover:text-primary"
              >
                <Ms name="share" className="text-[20px]" />
              </button>
            </div>
          </header>

          {/* Domain pill */}
          <div className="mb-space-lg flex flex-wrap items-center justify-between gap-space-md rounded-2xl bg-surface-container-low px-space-md py-3">
            <div className="flex items-center gap-space-sm">
              <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                {data.domain.label}
              </span>
              <span className="rounded-full bg-surface-container-lowest px-space-md py-1 font-label-md text-label-md font-semibold text-on-surface shadow-sm">
                {data.domain.value}
              </span>
              <span className="hidden text-outline-variant sm:inline">•</span>
              <span className="hidden font-label-md text-label-md text-on-surface-variant sm:inline">
                {visibleProducts.length} models compared (
                {4 - visibleProducts.length} open audition slot
                {4 - visibleProducts.length === 1 ? "" : "s"})
              </span>
            </div>
            <div className="flex items-center gap-2 font-label-sm text-label-sm text-primary">
              <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
              {data.domain.status}
            </div>
          </div>

          {/* Product columns */}
          <div className="mb-space-xl grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
            {data.products.map((product) =>
              removed[product.id] ? null : (
                <div
                  key={product.id}
                  className="group relative flex flex-col rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="mb-space-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label-sm text-label-sm font-semibold ${
                        product.verdictTone === "primary"
                          ? "bg-primary-fixed text-primary-container"
                          : product.verdictTone === "secondary"
                            ? "bg-secondary-fixed text-on-secondary-fixed-variant"
                            : "bg-surface-container-highest text-on-surface-variant"
                      }`}
                    >
                      <Ms name="spark" className="text-[13px]" filled />
                      {product.verdict}
                    </span>
                  </div>
                  <div className="relative mb-space-md aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-container-low">
                    <Image
                      src={product.imageUrl}
                      alt={product.imageAlt}
                      fill
                      className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 1024px) 50vw, 25vw"
                    />
                    <button
                      type="button"
                      title="Remove from comparison"
                      onClick={() => setRemoved((r) => ({ ...r, [product.id]: true }))}
                      className="absolute top-2 right-2 rounded-full bg-surface/80 p-1.5 text-on-surface-variant transition-colors hover:bg-surface hover:text-error"
                    >
                      <Ms name="close" className="text-[18px]" />
                    </button>
                  </div>
                  <div className="flex flex-1 flex-col">
                    <div className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      {product.brand}
                    </div>
                    <h3 className="mt-0.5 line-clamp-1 font-headline-sm text-headline-sm text-on-surface">
                      {product.name}
                    </h3>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-price-display text-price-display text-on-surface">
                        {product.price}
                      </span>
                      {product.comparePrice ? (
                        <span className="font-body-md text-body-md text-outline line-through">
                          {product.comparePrice}
                        </span>
                      ) : null}
                      <span
                        className={`ml-auto font-label-sm text-label-sm font-medium ${
                          product.priceBadgeTone === "secondary"
                            ? "font-semibold text-secondary"
                            : product.priceBadgeTone === "emerald"
                              ? "rounded bg-emerald-50 px-2 py-0.5 text-emerald-700"
                              : "text-primary"
                        }`}
                      >
                        {product.priceBadge}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 font-label-md text-label-md text-on-surface-variant">
                      <Ms
                        name="star"
                        className="text-[16px] text-secondary-container"
                        filled
                      />
                      <span className="font-bold text-on-surface">{product.rating}</span>
                      <span className="text-outline">{product.reviews}</span>
                    </div>
                    <div className="mt-space-sm flex items-center gap-2 font-label-sm text-label-sm text-on-surface">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" />
                      <span>{product.stock}</span>
                    </div>
                    <div className="mt-space-md flex flex-col gap-2 pt-space-sm">
                      <button
                        type="button"
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-inverse-surface px-4 py-2.5 font-label-md text-label-md font-semibold text-inverse-on-surface shadow-sm transition-all hover:bg-on-surface"
                      >
                        <Ms name="shopping_bag" className="text-[18px]" />
                        {product.bagCta}
                      </button>
                      <div className="flex items-center justify-between px-1 font-label-sm text-label-sm">
                        <Link href={product.pdpHref} className="text-primary hover:underline">
                          View Full Atelier PDP
                        </Link>
                        <span className="text-outline-variant">•</span>
                        <button
                          type="button"
                          onClick={() => setRemoved((r) => ({ ...r, [product.id]: true }))}
                          className="text-on-surface-variant transition-colors hover:text-error"
                        >
                          Clear Column
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ),
            )}

            {/* Empty / restored slot */}
            <div className="flex flex-col justify-between rounded-2xl bg-surface-container-low/60 p-space-md shadow-[inset_0_0_0_1.5px_rgba(201,196,216,0.4)] transition-all hover:bg-surface-container-low">
              <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                <div className="mb-space-sm flex h-14 w-14 items-center justify-center rounded-full bg-surface-container text-primary-container shadow-sm">
                  <Ms name="add" className="text-[28px]" />
                </div>
                <h4 className="font-headline-sm text-headline-sm text-on-surface">
                  {data.emptySlot.title}
                </h4>
                <p className="mt-1 max-w-[210px] font-body-md text-body-md text-on-surface-variant">
                  {data.emptySlot.body}
                </p>
                <Link
                  href={data.emptySlot.browseHref}
                  className="mt-space-md rounded-full bg-surface-container-lowest px-space-md py-2 font-label-md text-label-md font-semibold text-on-surface shadow-sm transition-all hover:bg-surface-container"
                >
                  {data.emptySlot.browseCta}
                </Link>
              </div>
              <div className="rounded-xl bg-surface-container-lowest/80 p-3 pt-space-md">
                <div className="mb-2 font-label-sm text-label-sm font-semibold tracking-wider text-on-surface-variant uppercase">
                  {data.emptySlot.peersLabel}
                </div>
                <div className="space-y-1.5">
                  {data.emptySlot.peers.map((peer) => (
                    <button
                      key={peer}
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg p-2 text-left font-label-md text-label-md transition-colors hover:bg-surface-container"
                    >
                      <span className="truncate">{peer}</span>
                      <span className="shrink-0 font-semibold text-primary">+ Add</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* AI insight */}
          <section className="relative mb-space-xl overflow-hidden rounded-3xl bg-surface-container-lowest p-space-lg shadow-sm lg:p-space-xl">
            <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
            <div className="mb-space-sm flex items-center gap-space-xs text-primary">
              <Ms name="auto_awesome" className="text-[24px]" filled />
              <span className="font-label-lg text-label-lg font-semibold tracking-widest uppercase">
                {data.ai.eyebrow}
              </span>
            </div>
            <h2 className="mb-space-md max-w-2xl font-headline-lg text-headline-lg text-on-surface">
              {data.ai.title}
            </h2>
            <div className="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-3">
              {data.ai.pillars.map((pillar) => (
                <div
                  key={pillar.title}
                  className="flex flex-col justify-between rounded-2xl bg-surface-container-low p-space-md"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className={`font-label-sm text-label-sm font-semibold tracking-wider uppercase ${
                          pillar.labelTone === "primary"
                            ? "text-primary"
                            : pillar.labelTone === "tertiary"
                              ? "text-tertiary"
                              : "text-secondary-container"
                        }`}
                      >
                        {pillar.label}
                      </span>
                      <Ms
                        name={pillar.icon}
                        className={`text-[18px] ${
                          pillar.labelTone === "primary"
                            ? "text-primary"
                            : pillar.labelTone === "tertiary"
                              ? "text-tertiary"
                              : "text-secondary-container"
                        }`}
                      />
                    </div>
                    <div className="mb-1 font-headline-sm text-headline-sm text-on-surface">
                      {pillar.title}
                    </div>
                    <p className="font-body-md text-body-md text-on-surface-variant">{pillar.body}</p>
                  </div>
                  <div className="mt-space-md flex items-center gap-1 pt-space-xs font-label-sm text-label-sm font-semibold text-on-surface">
                    <span>{pillar.scoreLabel}</span>
                    <span className="ml-auto text-primary">{pillar.score}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-space-sm rounded-2xl bg-surface-container p-space-md">
              <div className="flex flex-col items-stretch gap-space-sm sm:flex-row sm:items-center">
                <div className="relative flex flex-1 items-center">
                  <Ms
                    name="psychology_alt"
                    className="absolute left-3 text-[20px] text-primary-container"
                  />
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") consult();
                    }}
                    placeholder={data.ai.placeholder}
                    className="w-full rounded-full bg-surface-container-lowest py-2.5 pr-4 pl-10 font-body-md text-body-md text-on-surface shadow-sm placeholder:text-on-surface-variant/60 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => consult()}
                  className="flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary-container px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-sm transition-all hover:bg-primary"
                >
                  <span>Consult Advisor</span>
                  <Ms name="arrow_forward" className="text-[16px]" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  Popular queries:
                </span>
                {data.ai.chips.map((chip, i) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => consult(data.ai.chipQueries[i])}
                    className="rounded-full bg-surface-container-lowest px-3 py-1 font-label-sm text-label-sm text-on-surface shadow-sm transition-all hover:bg-primary-fixed hover:text-primary-container"
                  >
                    &quot;{chip}&quot;
                  </button>
                ))}
              </div>
              {aiOpen ? (
                <div className="mt-2 rounded-xl bg-surface-container-lowest p-space-md text-on-surface">
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                      <Ms name="smart_toy" className="text-[16px]" filled />
                    </div>
                    <div className="space-y-1">
                      <div className="font-label-md text-label-md font-semibold text-primary">
                        Lumière AI Concierge Response:
                      </div>
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        {aiLoading ? (
                          <span className="text-outline italic">
                            Synthesizing audio lab metrics and Dhaka climatic parameters...
                          </span>
                        ) : (
                          aiAnswer
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          {/* Spec grid */}
          <section className="mb-space-xl overflow-x-auto rounded-3xl bg-surface-container-lowest p-space-lg shadow-sm lg:p-space-xl">
            <div className="min-w-[840px]">
              <div className="flex items-center justify-between pb-space-md">
                <div>
                  <h2 className="font-headline-md text-headline-md text-on-surface">
                    {data.specs.title}
                  </h2>
                  <p className="mt-0.5 font-body-md text-body-md text-on-surface-variant">
                    {data.specs.blurb}
                  </p>
                </div>
                <div className="flex items-center gap-2 font-label-sm text-label-sm text-on-surface-variant">
                  <span className="h-3 w-3 rounded bg-secondary-fixed" />
                  <span>Highlighted differences</span>
                </div>
              </div>
              <div className="mb-2 grid grid-cols-4 rounded-xl bg-surface-container-low px-space-md py-3 font-label-md text-label-md font-semibold tracking-wider text-on-surface uppercase">
                <div className="col-span-1">Specification Parameter</div>
                {data.products.map((p) => (
                  <div key={p.id} className="col-span-1">
                    {p.colLabel}
                  </div>
                ))}
              </div>
              {data.specs.groups.map((group, gi) => (
                <div key={group.title} className="spec-group">
                  <div
                    className={`flex items-center justify-between rounded-lg bg-surface-container px-space-md py-space-sm font-label-md text-label-md font-bold tracking-wide text-on-surface ${
                      gi === 0 ? "mt-space-md" : "mt-space-lg"
                    }`}
                  >
                    <span>{group.title}</span>
                    <Ms name={group.icon} className="text-[18px]" />
                  </div>
                  {group.rows.map((row) => {
                    if (diffOnly && !row.diff) return null;
                    return (
                      <div
                        key={row.label}
                        className={`grid grid-cols-4 rounded-lg px-space-md py-4 transition-colors hover:bg-surface-container-low/40 ${
                          diffOnly && row.diff ? "bg-primary-fixed/20" : ""
                        }`}
                      >
                        <div className="font-label-md text-label-md font-medium text-on-surface-variant">
                          {row.label}
                        </div>
                        {row.cells.map((raw, ci) => {
                          const cell = raw as CompareSpecCell;
                          return (
                            <div
                              key={`${row.label}-${ci}`}
                              className={`font-body-md text-body-md text-on-surface ${cellClasses(cell)} ${
                                cell.icon ? "flex items-center gap-1.5" : ""
                              }`}
                            >
                              {cell.icon === "check" ? (
                                <Ms name="check_circle" className="text-[16px] text-emerald-600" />
                              ) : null}
                              {cell.icon === "star" ? (
                                <Ms name="star" className="text-[16px] text-primary" />
                              ) : null}
                              <span>
                                {cell.text}
                                {cell.note ? (
                                  <span
                                    className={`font-label-sm text-label-sm ${
                                      cell.tone === "primary"
                                        ? "font-medium text-primary"
                                        : "text-outline"
                                    }`}
                                  >
                                    {" "}
                                    {cell.note}
                                  </span>
                                ) : null}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

          {/* Alternatives */}
          <section className="mb-space-xl">
            <div className="mb-space-md flex items-end justify-between">
              <div>
                <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                  {data.alternatives.eyebrow}
                </span>
                <h2 className="mt-0.5 font-headline-md text-headline-md text-on-surface">
                  {data.alternatives.title}
                </h2>
              </div>
              <Link
                href={data.alternatives.browseHref}
                className="flex items-center gap-1 font-label-md text-label-md text-primary hover:underline"
              >
                {data.alternatives.browseLabel}
                <Ms name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-3">
              {data.alternatives.items.map((item) => (
                <div
                  key={item.name}
                  className="group flex items-center gap-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all hover:shadow-md"
                >
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-container-low">
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      fill
                      className="object-contain p-2 transition-transform group-hover:scale-105"
                      sizes="96px"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-label-sm text-label-sm text-on-surface-variant uppercase">
                      {item.eyebrow}
                    </div>
                    <h4 className="truncate font-headline-sm text-headline-sm text-on-surface">
                      {item.name}
                    </h4>
                    <div className="mt-1 font-price-display text-price-display text-on-surface">
                      {item.price}
                    </div>
                    <button
                      type="button"
                      className="mt-2 flex items-center gap-1 font-label-sm text-label-sm font-semibold text-primary hover:underline"
                    >
                      + Swap into Comparison
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Trust */}
          <section className="mb-space-md grid grid-cols-1 gap-space-md rounded-2xl bg-surface-container-low px-space-md py-space-lg md:grid-cols-4">
            {data.trust.map((item) => (
              <div key={item.title} className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-lowest text-primary shadow-sm">
                  <Ms name={item.icon} className="text-[20px]" />
                </div>
                <div>
                  <h5 className="font-label-lg text-label-lg font-semibold text-on-surface">
                    {item.title}
                  </h5>
                  <p className="font-body-md text-body-md text-on-surface-variant">{item.body}</p>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
