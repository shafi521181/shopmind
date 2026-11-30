"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { returnsPolicyDesignFixture as data } from "@/data/fixtures/returns-policy-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

function trustIconTone(tone: string) {
  if (tone === "secondary") return "text-secondary";
  if (tone === "primaryContainer") return "text-primary-container";
  if (tone === "onSurface") return "text-on-surface";
  return "text-primary";
}

function pillarIconWrap(tone: string) {
  if (tone === "secondary") return "text-secondary group-hover:bg-secondary-fixed";
  if (tone === "tertiary") return "text-tertiary group-hover:bg-tertiary-fixed";
  return "text-primary group-hover:bg-primary-fixed";
}

function pillarCtaTone(tone: string) {
  if (tone === "secondary") return "text-secondary";
  if (tone === "tertiary") return "text-tertiary";
  return "text-primary";
}

function codeTone(tone: string) {
  if (tone === "secondary") return "text-secondary";
  if (tone === "onSurface") return "text-on-surface";
  return "text-primary";
}

export function ReturnsPolicyDesignView() {
  const [query, setQuery] = useState<string>("");
  const [division, setDivision] = useState<string>(data.estimator.divisions[0].value);
  const [district, setDistrict] = useState<string>(data.estimator.districts[0].value);
  const [thana, setThana] = useState<string>(data.estimator.thanas[0].value);
  const [postal, setPostal] = useState<string>(data.estimator.postalDefault);
  const [reason, setReason] = useState<string>(data.wizard.reasons[0]);
  const [resolution, setResolution] = useState<string>(data.wizard.resolutions[0].id);
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(data.legal.faqs.map((f, i) => [i, f.open])),
  );
  const [aiAnswer, setAiAnswer] = useState<string>(data.concierge.prompts[0].answer);
  const [aiBusy, setAiBusy] = useState(false);

  const simulateAi = (id: string) => {
    const prompt = data.concierge.prompts.find((p) => p.id === id);
    if (!prompt) return;
    setAiBusy(true);
    window.setTimeout(() => {
      setAiAnswer(prompt.answer);
      setAiBusy(false);
    }, 250);
  };

  return (
    <main className="w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* Section 1: Masthead */}
        <section className="relative w-full overflow-hidden bg-surface-container-low/60 pt-space-xl pb-space-xl">
          <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-primary-container/5 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-secondary-container/10 blur-3xl" />
          <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col gap-space-lg px-margin-sm lg:px-margin">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant"
            >
              {data.breadcrumb.map((crumb, i) => (
                <span key={crumb.label} className="contents">
                  {i > 0 ? <span className="font-normal text-outline-variant">/</span> : null}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-primary">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-semibold tracking-wide text-on-surface">{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>

            <div className="grid grid-cols-1 items-end gap-space-lg lg:grid-cols-12">
              <div className="flex flex-col gap-space-sm lg:col-span-8">
                <div className="inline-flex w-fit items-center gap-2 rounded-full bg-surface-container-high px-3 py-1">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-primary-container" />
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                    {data.masthead.badge}
                  </span>
                </div>
                <h1 className="font-headline-2xl text-headline-2xl tracking-tight text-on-surface">
                  {data.masthead.titleLine1}
                  <br />
                  <span className="font-headline-xl text-headline-xl font-normal text-on-surface-variant italic">
                    {data.masthead.titleLine2}
                  </span>
                </h1>
                <p className="mt-space-xs max-w-2xl font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
                  {data.masthead.body}
                </p>
              </div>
              <div className="flex flex-col justify-end gap-space-sm sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
                <a
                  href="#shipping-estimator"
                  className="inline-flex items-center justify-center gap-space-xs rounded-full bg-on-background px-space-lg py-3 font-label-lg text-label-lg text-surface-container-lowest shadow-md transition-all hover:bg-tertiary"
                >
                  <span>{data.masthead.primaryCta}</span>
                  <Ms name="arrow_downward" className="text-[18px]" />
                </a>
                <a
                  href="#wizard-section"
                  className="inline-flex items-center justify-center gap-space-xs rounded-full bg-surface-container-lowest px-space-lg py-3 font-label-lg text-label-lg text-on-surface shadow-sm transition-all hover:shadow-md"
                >
                  <span>{data.masthead.secondaryCta}</span>
                  <Ms name="arrow_forward" className="text-[18px] text-primary" />
                </a>
              </div>
            </div>

            <div className="mt-space-md rounded-2xl bg-surface-container-lowest/80 p-space-md shadow-sm backdrop-blur-md pt-space-md">
              <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-4">
                {data.trust.map((item) => (
                  <div key={item.label} className="flex items-center gap-space-sm">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container ${trustIconTone(item.iconTone)}`}
                    >
                      <Ms name={item.icon} className="text-[22px]" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                        {item.label}
                      </span>
                      <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                        {item.value}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Search */}
        <section className="w-full bg-surface py-space-lg">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="relative mx-auto flex max-w-4xl flex-col gap-space-sm">
              <div className="relative flex items-center rounded-full bg-surface-container-lowest px-space-md py-2 shadow-sm transition-shadow hover:shadow-md">
                <Ms name="search_spark" className="mr-space-sm text-[24px] text-primary" />
                <input
                  id="policy-search-input"
                  className="w-full bg-transparent font-body-lg text-body-lg text-on-surface placeholder:text-outline focus:outline-none"
                  placeholder={data.search.placeholder}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <div className="hidden items-center gap-1 rounded-md bg-surface-container-high px-2.5 py-1 font-label-sm text-label-sm text-on-surface-variant sm:flex">
                  <span>⌘</span>
                  <span>K</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-space-xs pt-space-xs">
                <span className="mr-1 font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                  {data.search.frequentLabel}
                </span>
                {data.search.chips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="rounded-full bg-surface-container-low px-3 py-1.5 font-label-md text-label-md text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                    onClick={() => setQuery(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Pillars */}
        <section className="w-full bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mb-space-lg flex flex-col justify-between md:flex-row md:items-end">
              <div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  {data.pillars.eyebrow}
                </span>
                <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">{data.pillars.title}</h2>
              </div>
              <p className="mt-2 max-w-md font-body-md text-body-md text-on-surface-variant md:mt-0">
                {data.pillars.body}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-4">
              {data.pillars.items.map((pillar) => (
                <div
                  key={pillar.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm transition-all hover:shadow-md"
                >
                  <div
                    className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r ${pillar.hoverBar} opacity-0 transition-opacity group-hover:opacity-100`}
                  />
                  <div>
                    <div className="mb-space-md flex items-center justify-between">
                      <span className="font-label-sm text-label-sm font-bold text-outline">
                        PILLAR {pillar.id}
                      </span>
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full bg-surface-container transition-colors ${pillarIconWrap(pillar.iconTone)}`}
                      >
                        <Ms name={pillar.icon} className="text-[20px]" />
                      </div>
                    </div>
                    <h3 className="mb-2 font-headline-sm text-headline-sm text-on-surface">{pillar.title}</h3>
                    <p className="mb-space-md font-body-md text-body-md text-on-surface-variant">{pillar.body}</p>
                  </div>
                  <div>
                    <div className="mb-space-md flex flex-wrap gap-1.5">
                      {pillar.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm text-on-surface-variant"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <a
                      href={pillar.href}
                      className={`inline-flex items-center font-label-lg text-label-lg font-semibold transition-all group-hover:gap-2 ${pillarCtaTone(pillar.ctaTone)}`}
                    >
                      <span>{pillar.cta}</span>
                      <Ms name="arrow_forward" className="ml-1 text-[16px]" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Shipping estimator */}
        <section id="shipping-estimator" className="w-full bg-surface-container-low py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mx-auto mb-space-lg flex max-w-2xl flex-col text-center">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                {data.estimator.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">{data.estimator.title}</h2>
              <p className="mt-2 font-body-md text-body-md text-on-surface-variant">{data.estimator.body}</p>
            </div>
            <div className="grid grid-cols-1 items-start gap-space-lg lg:grid-cols-12">
              <div className="flex flex-col gap-space-md rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-5">
                <div className="flex items-center gap-space-xs pb-space-xs">
                  <Ms name="pin_drop" className="text-[20px] text-primary" />
                  <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                    {data.estimator.formTitle}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      Division
                    </label>
                    <select
                      className="w-full rounded-xl bg-surface-container px-3 py-2.5 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      value={division}
                      onChange={(e) => setDivision(e.target.value)}
                    >
                      {data.estimator.divisions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      District
                    </label>
                    <select
                      className="w-full rounded-xl bg-surface-container px-3 py-2.5 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                    >
                      {data.estimator.districts.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      Thana / Enclave
                    </label>
                    <select
                      className="w-full rounded-xl bg-surface-container px-3 py-2.5 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      value={thana}
                      onChange={(e) => setThana(e.target.value)}
                    >
                      {data.estimator.thanas.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      Postal Code
                    </label>
                    <input
                      className="w-full rounded-xl bg-surface-container px-3 py-2.5 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      type="text"
                      value={postal}
                      onChange={(e) => setPostal(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-space-lg py-3 font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-all hover:bg-primary-container"
                  onClick={() =>
                    document.getElementById("policy-search-input")?.scrollIntoView({
                      behavior: "smooth",
                    })
                  }
                >
                  <Ms name="verified" className="text-[18px]" />
                  <span>{data.estimator.checkCta}</span>
                </button>
                <div className="flex items-center justify-between pt-space-xs font-label-sm text-label-sm text-outline">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                    {data.estimator.geofence}
                  </span>
                  <span>{data.estimator.updated}</span>
                </div>
              </div>

              <div className="flex flex-col gap-space-md rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-space-xs">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-primary-fixed px-3 py-1 font-label-sm text-label-sm font-bold tracking-wider text-on-primary-fixed uppercase">
                      {data.estimator.resultBadge}
                    </span>
                    <span className="font-label-md text-label-md text-on-surface-variant">
                      {data.estimator.resultZone}
                    </span>
                  </div>
                  <span className="flex items-center gap-1 font-label-sm text-label-sm font-semibold text-secondary">
                    <Ms name="bolt" className="text-[16px]" /> {data.estimator.velocity}
                  </span>
                </div>
                {data.estimator.methods.map((method) => (
                  <div
                    key={method.title}
                    className="flex flex-col justify-between gap-space-sm rounded-xl bg-surface-container-low p-space-md transition-colors hover:bg-surface-container sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-space-sm">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-container-lowest shadow-sm ${
                          method.iconTone === "secondary" ? "text-secondary" : "text-primary"
                        }`}
                      >
                        <Ms name={method.icon} className="text-[20px]" />
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <h4 className="font-label-lg text-label-lg font-bold text-on-surface">
                            {method.title}
                          </h4>
                          <span
                            className={`rounded-full px-2 py-0.5 font-label-sm text-[10px] font-bold ${
                              method.badgeTone === "secondary"
                                ? "bg-secondary-fixed text-on-secondary-fixed"
                                : "bg-surface-container-high text-on-surface-variant"
                            }`}
                          >
                            {method.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 font-body-md text-body-md text-on-surface-variant">
                          {method.body}
                        </p>
                        <span className="mt-1 font-label-sm text-label-sm text-outline">{method.note}</span>
                      </div>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <span className="font-price-display text-price-display text-on-surface">
                        {method.price}
                      </span>
                      <span className="block font-label-sm text-label-sm text-on-surface-variant">
                        {method.priceMeta}{" "}
                        {method.struck ? (
                          <span className="text-outline line-through">{method.struck}</span>
                        ) : null}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-space-xs pt-space-xs font-label-md text-label-md text-on-surface-variant">
                  <div className="flex items-center gap-2">
                    <Ms name="payments" className="text-[18px] text-secondary" />
                    <span>
                      <strong>Cash on Delivery (COD):</strong> Available up to ৳150,000
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Ms name="contactless" className="text-[18px] text-primary" />
                    <span>{data.estimator.pos}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Return wizard */}
        <section id="wizard-section" className="w-full bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mb-space-lg flex flex-col">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                {data.wizard.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">{data.wizard.title}</h2>
              <p className="mt-1 max-w-xl font-body-md text-body-md text-on-surface-variant">{data.wizard.body}</p>
            </div>

            <div className="mb-space-lg overflow-x-auto pb-2">
              <div className="flex min-w-[700px] items-center justify-between">
                {data.wizard.steps.map((step, i) => (
                  <span key={step.id} className="contents">
                    {i > 0 ? (
                      <div
                        className={`mx-2 h-0.5 flex-1 ${
                          step.state === "pending" ? "bg-outline-variant" : "bg-on-background"
                        }`}
                      />
                    ) : null}
                    <div
                      className={`flex items-center gap-2 ${step.state === "pending" ? "opacity-60" : ""}`}
                    >
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-full font-label-sm text-label-sm font-bold ${
                          step.state === "done"
                            ? "bg-on-background text-surface-container-lowest"
                            : step.state === "active"
                              ? "bg-primary text-on-primary"
                              : "bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        {step.id}
                      </div>
                      <span
                        className={`font-label-sm text-label-sm ${
                          step.state === "active"
                            ? "font-bold text-primary"
                            : step.state === "done"
                              ? "font-semibold text-on-surface"
                              : "text-on-surface-variant"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-surface-container-lowest p-space-lg shadow-md lg:p-space-xl">
              <div className="grid grid-cols-1 gap-space-xl lg:grid-cols-12">
                <div className="flex flex-col gap-space-md lg:col-span-5">
                  <div className="flex items-center justify-between pb-space-xs">
                    <span className="font-label-sm text-label-sm tracking-wider text-outline uppercase">
                      {data.wizard.dossierLabel}
                    </span>
                    <span className="rounded-full bg-surface-container-high px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-surface">
                      {data.wizard.orderId}
                    </span>
                  </div>
                  <div className="flex items-center gap-space-md rounded-2xl bg-surface-container-low p-space-md">
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-container-high">
                      <Image
                        src={data.wizard.product.imageUrl}
                        alt={data.wizard.product.imageAlt}
                        fill
                        className="object-cover"
                        sizes="96px"
                      />
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <span className="font-label-sm text-label-sm font-bold tracking-wider text-primary uppercase">
                        {data.wizard.product.archive}
                      </span>
                      <h3 className="truncate font-headline-sm text-headline-sm text-on-surface">
                        {data.wizard.product.name}
                      </h3>
                      <span className="font-body-md text-body-md text-on-surface-variant">
                        {data.wizard.product.meta}
                      </span>
                      <span className="mt-1 font-price-display text-price-display text-on-surface">
                        {data.wizard.product.price}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low/70 p-space-md">
                    {data.wizard.metaRows.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant"
                      >
                        <span>{row.label}</span>
                        <span
                          className={`font-semibold ${
                            row.tone === "secondary"
                              ? "text-secondary"
                              : row.tone === "primary"
                                ? "text-primary"
                                : "text-on-surface"
                          }`}
                        >
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="text-left font-label-sm text-label-sm text-outline transition-colors hover:text-on-surface"
                  >
                    {data.wizard.switchItem}
                  </button>
                </div>

                <div className="flex flex-col gap-space-md lg:col-span-7">
                  <div>
                    <label className="mb-1 block font-label-lg text-label-lg font-semibold text-on-surface">
                      {data.wizard.reasonLabel}
                    </label>
                    <select
                      className="w-full rounded-xl bg-surface-container px-4 py-3 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary/20 focus:outline-none"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    >
                      {data.wizard.reasons.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block font-label-lg text-label-lg font-semibold text-on-surface">
                      {data.wizard.resolutionLabel}
                    </label>
                    <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
                      {data.wizard.resolutions.map((res) => (
                        <label
                          key={res.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl p-space-sm ${
                            resolution === res.id
                              ? "bg-primary-fixed/30"
                              : "bg-surface-container-low transition-colors hover:bg-surface-container"
                          }`}
                        >
                          <input
                            checked={resolution === res.id}
                            className="mt-1 text-primary focus:ring-0"
                            name="resolution"
                            type="radio"
                            onChange={() => setResolution(res.id)}
                          />
                          <div className="flex flex-col">
                            <span className="font-label-lg text-label-lg font-bold text-on-surface">
                              {res.title}
                            </span>
                            <span className="font-body-md text-[13px] text-body-md text-on-surface-variant">
                              {res.body}
                            </span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-label-lg text-label-lg font-semibold text-on-surface">
                      {data.wizard.proofLabel}
                    </label>
                    <div className="flex flex-col items-center justify-between gap-space-md rounded-2xl bg-surface-container-low p-space-md sm:flex-row">
                      <div className="flex items-center gap-space-sm">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-container-highest text-primary">
                          <Ms name="verified" className="text-[24px]" />
                        </div>
                        <div className="flex flex-col">
                          <span className="truncate font-label-md text-label-md font-bold text-on-surface">
                            {data.wizard.proofFile}
                          </span>
                          <span className="font-label-sm text-label-sm text-on-surface-variant">
                            {data.wizard.proofMeta}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="rounded-full bg-surface-container-highest px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container"
                        >
                          Replace
                        </button>
                        <span className="flex items-center text-primary">
                          <Ms name="check_circle" className="text-[20px]" />
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-xl bg-surface-container-high/60 p-space-sm">
                    <Ms name="info" className="mt-0.5 text-[18px] text-secondary" />
                    <p className="font-body-md text-[13px] text-body-md text-on-surface-variant">
                      <strong>Gulshan White-Glove Guarantee:</strong>{" "}
                      {data.wizard.trustNote.replace("Gulshan White-Glove Guarantee: ", "")}
                    </p>
                  </div>
                  <div className="flex flex-col items-center justify-between gap-space-sm pt-space-xs sm:flex-row">
                    <button
                      type="button"
                      className="w-full rounded-full bg-surface-container-high px-6 py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container sm:w-auto"
                    >
                      {data.wizard.modifyCta}
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-primary px-8 py-3 font-label-lg text-label-lg font-semibold text-on-primary shadow-md transition-all hover:bg-primary-container sm:w-auto"
                    >
                      <span>{data.wizard.submitCta}</span>
                      <Ms name="arrow_forward" className="text-[18px]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Refund lifecycle */}
        <section id="refund-lifecycle" className="w-full bg-surface-container-low py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mb-space-lg flex flex-col">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                {data.refundLifecycle.eyebrow}
              </span>
              <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">
                {data.refundLifecycle.title}
              </h2>
              <p className="mt-1 max-w-xl font-body-md text-body-md text-on-surface-variant">
                {data.refundLifecycle.body}
              </p>
            </div>
            <div className="mb-space-xl grid grid-cols-1 gap-space-md md:grid-cols-3 lg:grid-cols-5">
              {data.refundLifecycle.steps.map((step) => (
                <div
                  key={step.code}
                  className="relative flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-md shadow-sm"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`font-label-sm text-label-sm font-bold ${codeTone(step.codeTone)}`}>
                      {step.code}
                    </span>
                    <Ms name={step.icon} className={`text-[20px] ${codeTone(step.codeTone)}`} />
                  </div>
                  <div>
                    <h4 className="mb-1 font-label-lg text-label-lg font-bold text-on-surface">{step.title}</h4>
                    <p className="whitespace-pre-line font-body-md text-[13px] text-body-md text-on-surface-variant">
                      {step.body}
                    </p>
                  </div>
                  <span className="mt-3 block font-label-sm text-label-sm text-outline">{step.time}</span>
                </div>
              ))}
            </div>
            <div className="rounded-3xl bg-surface-container-lowest p-space-lg shadow-sm">
              <div className="flex flex-col justify-between gap-space-md pb-space-md lg:flex-row lg:items-center">
                <div className="flex items-center gap-space-sm">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-fixed/50 text-secondary">
                    <Ms name="account_balance_wallet" className="text-[28px]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-label-sm text-label-sm tracking-wider text-outline uppercase">
                        {data.refundLifecycle.tracker.label}
                      </span>
                      <span className="rounded-full bg-secondary-fixed px-2 py-0.5 font-label-sm text-[10px] font-bold text-on-secondary-fixed">
                        {data.refundLifecycle.tracker.status}
                      </span>
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      {data.refundLifecycle.tracker.title}
                    </h3>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-space-md sm:flex-row sm:items-center">
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm tracking-wider text-outline uppercase">
                      {data.refundLifecycle.tracker.amountLabel}
                    </span>
                    <span className="font-price-display text-price-display text-primary">
                      {data.refundLifecycle.tracker.amount}
                    </span>
                    <span className="font-label-sm text-[10px] text-on-surface-variant">
                      {data.refundLifecycle.tracker.amountMeta}
                    </span>
                  </div>
                  <a
                    href="#"
                    className="rounded-full bg-surface-container-high px-4 py-2 font-label-sm text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container"
                  >
                    {data.refundLifecycle.tracker.download}
                  </a>
                </div>
              </div>
              <div className="flex flex-col items-start justify-between gap-space-sm pt-space-md font-label-md text-label-md text-on-surface-variant md:flex-row md:items-center">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                  <span>
                    Destination: <strong>bKash Merchant Escrow (+880 1712-***678)</strong>
                  </span>
                </div>
                <div>{data.refundLifecycle.tracker.reference}</div>
                <div>{data.refundLifecycle.tracker.completed}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: FAQ accordion */}
        <section className="w-full bg-surface py-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="grid grid-cols-1 gap-space-xl lg:grid-cols-12">
              <div className="flex h-fit flex-col gap-space-md lg:sticky lg:top-36 lg:col-span-4">
                <div>
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                    {data.legal.eyebrow}
                  </span>
                  <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">{data.legal.title}</h2>
                  <p className="mt-2 font-body-md text-body-md text-on-surface-variant">{data.legal.body}</p>
                </div>
                <div className="flex flex-col gap-space-sm rounded-2xl bg-surface-container-low p-space-md">
                  <span className="font-label-sm text-label-sm font-bold tracking-wider text-on-surface uppercase">
                    {data.legal.sealTitle}
                  </span>
                  {data.legal.seals.map((seal) => (
                    <div
                      key={seal.text}
                      className="flex items-center gap-2 font-label-sm text-label-sm text-on-surface-variant"
                    >
                      <Ms name={seal.icon} className="text-[18px] text-primary" />
                      <span>{seal.text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-space-sm lg:col-span-8">
                {data.legal.faqs.map((faq, i) => {
                  const open = !!openFaqs[i];
                  return (
                    <div
                      key={faq.q}
                      className={`rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all ${
                        open ? "shadow-md" : ""
                      }`}
                    >
                      <button
                        type="button"
                        className="flex w-full cursor-pointer list-none items-center justify-between text-left font-headline-sm text-headline-sm text-on-surface"
                        onClick={() => setOpenFaqs((prev) => ({ ...prev, [i]: !prev[i] }))}
                        aria-expanded={open}
                      >
                        <span>{faq.q}</span>
                        <Ms
                          name="expand_more"
                          className={`text-[24px] text-on-surface-variant transition-transform ${
                            open ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {open ? (
                        <div className="mt-space-md flex flex-col gap-3 font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                          {faq.paragraphs.map((p, pi) => (
                            <span key={pi} className="contents">
                              {faq.list && pi === 1 ? (
                                <ul className="flex list-disc flex-col gap-1 pl-5 font-body-md text-body-md text-on-surface-variant">
                                  {faq.list.map((li) => (
                                    <li key={li}>{li}</li>
                                  ))}
                                </ul>
                              ) : null}
                              <p>{p}</p>
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 8: Concierge */}
        <section id="concierge-support" className="w-full bg-surface-container-low/80 py-space-xl">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-xl px-margin-sm lg:px-margin">
            <div className="relative overflow-hidden rounded-3xl bg-surface-container-lowest p-space-lg shadow-md lg:p-space-xl">
              <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-primary/10 blur-2xl" />
              <div className="mb-space-sm flex items-center gap-space-xs">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary">
                  <Ms name="auto_awesome" className="text-[18px]" />
                </div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  {data.concierge.eyebrow}
                </span>
              </div>
              <h3 className="mb-2 font-headline-lg text-headline-lg text-on-surface">{data.concierge.title}</h3>
              <p className="mb-space-md max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
                {data.concierge.body}
              </p>
              <div className="mb-space-md flex flex-wrap gap-2">
                {data.concierge.prompts.map((prompt) => (
                  <button
                    key={prompt.id}
                    type="button"
                    className="rounded-full bg-surface-container px-3.5 py-1.5 font-label-md text-label-md text-primary transition-colors hover:bg-primary-fixed hover:text-on-primary-fixed"
                    onClick={() => simulateAi(prompt.id)}
                  >
                    {prompt.label}
                  </button>
                ))}
              </div>
              <div
                className={`rounded-2xl bg-surface-container-low p-space-md transition-all ${
                  aiBusy ? "opacity-50" : ""
                }`}
              >
                <div className="flex items-start gap-space-sm">
                  <Ms name="smart_toy" className="mt-0.5 text-[22px] text-primary" />
                  <div className="flex flex-col gap-1.5">
                    <span className="font-label-sm text-label-sm font-bold tracking-wider text-on-surface uppercase">
                      {data.concierge.engineLabel}
                    </span>
                    <p className="font-body-md text-body-md leading-relaxed text-on-surface">{aiAnswer}</p>
                    <div className="flex items-center gap-2 pt-1 font-label-sm text-label-sm text-outline">
                      <span className="flex items-center gap-1">
                        <Ms name="menu_book" className="text-[14px] text-secondary" />
                        {data.concierge.cited}
                      </span>
                      <span>·</span>
                      <span className="cursor-pointer text-primary hover:underline">
                        {data.concierge.viewClause}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-4">
              {data.concierge.support.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-container ${
                      item.iconTone === "secondary"
                        ? "text-secondary"
                        : item.iconTone === "tertiary"
                          ? "text-tertiary"
                          : "text-primary"
                    }`}
                  >
                    <Ms name={item.icon} className="text-[24px]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                      {item.label}
                    </span>
                    {item.href ? (
                      <a
                        href={item.href}
                        className={`font-label-lg text-label-lg font-bold text-on-surface transition-colors ${
                          item.iconTone === "secondary" ? "hover:text-secondary" : "hover:text-primary"
                        }`}
                      >
                        {item.value}
                      </a>
                    ) : (
                      <span className="font-label-lg text-label-lg font-bold text-on-surface">{item.value}</span>
                    )}
                    <span
                      className={`font-label-sm text-[11px] ${
                        item.metaTone === "secondary"
                          ? "font-medium text-secondary"
                          : "text-on-surface-variant"
                      }`}
                    >
                      {item.meta}
                    </span>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-center rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
                <Link
                  href="/ai"
                  className="flex h-full w-full items-center justify-center gap-2 rounded-xl bg-on-background px-space-md py-3 font-label-lg text-label-lg font-semibold text-surface-container-lowest transition-all hover:bg-tertiary"
                >
                  <Ms name="support_agent" className="text-[20px]" />
                  <span>{data.concierge.liveChat}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
