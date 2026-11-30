"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { helpCenterDesignPage as data } from "@/data/fixtures/help-center-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

export function HelpCenterDesignView() {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const applyChip = (text: string) => {
    setQuery(text);
    inputRef.current?.focus();
  };

  return (
    <main className="min-h-[calc(100vh-20rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* SECTION 1: Sub-Navigation */}
        <div className="w-full bg-surface-container-low/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-space-sm px-margin-sm py-3.5 lg:px-margin xl:flex-row xl:items-center">
            <div className="flex flex-wrap items-center gap-space-md">
              <nav className="flex items-center gap-1.5 pr-space-md font-label-md text-label-md text-on-surface-variant">
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
                <Ms name="chevron_right" className="text-[14px] text-outline" />
                <span className="font-semibold text-on-surface">Help Center</span>
              </nav>
              <div className="flex flex-wrap items-center gap-1.5">
                {data.subNav.map((item) => {
                  if (item.tone === "accent") {
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1.5 font-label-md text-label-md font-semibold text-primary transition-all hover:bg-primary-fixed-dim"
                      >
                        <span>{item.label}</span>
                        {"badge" in item && item.badge ? (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">
                            {item.badge}
                          </span>
                        ) : null}
                      </Link>
                    );
                  }
                  if (item.active) {
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        className="rounded-full bg-on-surface px-3.5 py-1.5 font-label-md text-label-md font-semibold text-surface-container-lowest transition-all"
                      >
                        {item.label}
                      </Link>
                    );
                  }
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="rounded-full bg-surface-container px-3.5 py-1.5 font-label-md text-label-md text-on-surface-variant transition-all hover:bg-surface-container-high hover:text-on-surface"
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 self-end rounded-full bg-surface-container-lowest px-3 py-1 text-on-surface shadow-sm xl:self-auto">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#0f5c41]" />
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {data.concierge.label}
              </span>
              <a
                href={data.concierge.tel}
                className="font-price-display text-[13px] font-bold text-primary hover:underline"
              >
                {data.concierge.phone}
              </a>
              <span className="pl-1 font-label-sm text-[10px] font-semibold tracking-wider text-on-surface-variant uppercase">
                {data.concierge.priority}
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 2: Hero */}
        <section className="relative w-full overflow-hidden bg-gradient-to-b from-surface via-surface-container-lowest to-surface pt-12 pb-16">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[720px] -translate-x-1/2 rounded-full bg-primary-fixed/20 blur-[100px]" />
          <div className="pointer-events-none absolute top-1/2 right-12 h-64 w-64 rounded-full bg-secondary-fixed/30 blur-[90px]" />
          <div className="relative mx-auto flex max-w-[1440px] flex-col items-center px-margin-sm text-center lg:px-margin">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-fixed/40 px-3.5 py-1.5 font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
              <Ms name="support_agent" className="text-[16px]" />
              <span>{data.hero.eyebrow}</span>
            </div>
            <h1 className="mb-4 max-w-3xl font-headline-2xl text-headline-2xl leading-tight tracking-tight text-on-surface lg:text-[60px]">
              {data.hero.title}
            </h1>
            <p className="mb-8 max-w-2xl font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
              {data.hero.body}
            </p>

            <div className="relative w-full max-w-3xl">
              <div className="relative flex items-center rounded-full bg-surface-container-lowest p-2 shadow-[0px_12px_32px_-4px_rgba(23,23,23,0.08)] transition-shadow focus-within:shadow-[0px_16px_40px_-6px_rgba(62,5,195,0.12)]">
                <div className="flex items-center pr-2 pl-4 text-primary-container">
                  <Ms name="search" className="text-[24px]" />
                </div>
                <input
                  ref={inputRef}
                  id="helpSearchInput"
                  className="w-full border-0 bg-transparent px-2 py-2.5 font-body-lg text-body-lg text-on-surface outline-none placeholder:text-outline"
                  placeholder={data.hero.placeholder}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <div className="hidden items-center gap-2 pr-2 sm:flex">
                  <kbd className="rounded bg-surface-container-low px-2.5 py-1 font-label-sm text-[11px] font-semibold tracking-wider text-on-surface-variant">
                    ⌘K
                  </kbd>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 rounded-full bg-on-surface px-6 py-2.5 font-label-lg text-label-lg font-semibold text-surface-container-lowest shadow-sm transition-all hover:bg-[#262626]"
                  >
                    <span>Search</span>
                    <Ms name="arrow_forward" className="text-[16px]" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="font-label-sm text-label-sm font-semibold tracking-wider text-outline uppercase">
                  Frequently Asked:
                </span>
                {data.hero.chips.map((chip) => (
                  <button
                    key={chip.text}
                    type="button"
                    onClick={() => applyChip(chip.text)}
                    className={`flex items-center gap-1 rounded-full bg-surface-container-low px-3 py-1 font-label-sm text-label-sm text-on-surface-variant transition-all hover:bg-primary-fixed/50 hover:text-primary ${
                      chip.icon ? "" : ""
                    }`}
                  >
                    {chip.icon ? (
                      <Ms name={chip.icon} className="text-[13px] text-primary" />
                    ) : null}
                    <span>{chip.text}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Recent Orders */}
        <section className="w-full bg-surface-container-low py-12">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary-container" />
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                    {data.ordersRail.eyebrow}
                  </span>
                </div>
                <h2 className="font-headline-lg text-headline-lg tracking-tight text-on-surface">
                  {data.ordersRail.title}
                </h2>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {data.ordersRail.subtitle}
                </p>
              </div>
              <Link
                href={data.ordersRail.allHref}
                className="flex items-center gap-1 self-start font-label-lg text-label-lg font-semibold text-primary hover:underline sm:self-auto"
              >
                <span>{data.ordersRail.allCta}</span>
                <Ms name="north_east" className="text-[16px]" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-space-md lg:grid-cols-2">
              {data.ordersRail.orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-md shadow-[0px_4px_20px_-2px_rgba(23,23,23,0.04)]"
                >
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface-container-low/40 px-3 py-2 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-label-sm text-label-sm font-bold tracking-wider text-on-surface uppercase">
                          Order {order.id}
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-outline-variant" />
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {order.when}
                        </span>
                      </div>
                      {order.status === "active" ? (
                        <span className="flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 font-label-sm text-label-sm font-bold text-[#0f5c41]">
                          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#0f5c41]" />
                          {order.statusLabel}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 rounded-full bg-surface-container-high px-2.5 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface-variant">
                          <Ms name="check_circle" className="text-[14px] text-[#0f5c41]" />
                          {order.statusLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex gap-4">
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-container">
                        <Image
                          src={order.image}
                          alt={order.alt}
                          fill
                          className="object-cover"
                          sizes="96px"
                        />
                      </div>
                      <div className="flex min-w-0 flex-col justify-center">
                        <span className="font-label-sm text-label-sm font-semibold tracking-wider text-outline uppercase">
                          {order.category}
                        </span>
                        <h3 className="truncate font-headline-sm text-[18px] text-on-surface">
                          {order.name}
                        </h3>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-price-display text-price-display text-on-surface">
                            {order.price}
                          </span>
                          <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm text-[11px] font-medium text-on-surface-variant">
                            {order.badge}
                          </span>
                        </div>
                        <div
                          className={`mt-2 flex items-center gap-1.5 font-label-md text-label-md font-semibold ${
                            order.noteTone === "success" ? "text-[#0f5c41]" : "text-primary"
                          }`}
                        >
                          <Ms name={order.noteIcon} className="text-[16px]" />
                          <span>{order.note}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 pt-4">
                    {order.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 font-label-sm text-label-sm font-semibold transition-all ${
                          action.tone === "primary"
                            ? "bg-primary text-on-primary shadow-sm hover:bg-primary/90"
                            : action.tone === "dark"
                              ? "bg-on-surface text-surface-container-lowest hover:bg-[#262626]"
                              : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                        }`}
                      >
                        <Ms name={action.icon} className="text-[16px]" />
                        <span>{action.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: Categories */}
        <section className="w-full bg-surface py-16">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mx-auto mb-12 max-w-xl text-center">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-outline uppercase">
                {data.categories.eyebrow}
              </span>
              <h2 className="mt-1 mb-2 font-headline-xl text-headline-xl tracking-tight text-on-surface">
                {data.categories.title}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">{data.categories.body}</p>
            </div>
            <div className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-3">
              {data.categories.items.map((cat) => (
                <Link
                  key={cat.title}
                  href={cat.href}
                  className="group flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-[0px_4px_20px_-2px_rgba(23,23,23,0.03)] transition-all hover:bg-surface-container-low hover:shadow-[0px_12px_32px_-4px_rgba(23,23,23,0.06)]"
                >
                  <div>
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-surface-container text-on-surface transition-all group-hover:bg-primary group-hover:text-on-primary">
                      <Ms name={cat.icon} className="text-[24px]" />
                    </div>
                    <h3 className="mb-2 font-headline-sm text-headline-sm text-on-surface">{cat.title}</h3>
                    <p className="mb-6 font-body-md text-body-md leading-relaxed text-on-surface-variant">
                      {cat.body}
                    </p>
                  </div>
                  <div className="flex items-center justify-between font-label-sm text-label-sm text-outline transition-colors group-hover:text-primary">
                    <span className="font-semibold tracking-wider uppercase">{cat.guides}</span>
                    <Ms
                      name="arrow_forward"
                      className="text-[18px] transition-transform group-hover:translate-x-1"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: FAQ */}
        <section className="w-full bg-surface-container-low/60 py-16">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  {data.faq.eyebrow}
                </span>
                <h2 className="mt-1 font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  {data.faq.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  {data.faq.pdfHint}
                </span>
                <Link
                  href="/policies/returns"
                  className="font-label-md text-label-md font-semibold text-primary hover:underline"
                >
                  {data.faq.pdfCta}
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-space-md lg:grid-cols-2">
              {[data.faq.left, data.faq.right].map((column, colIdx) => (
                <div key={colIdx} className="space-y-3">
                  {column.map((item) => (
                    <Link
                      key={item.title}
                      href="/help/faq"
                      className="group block cursor-pointer rounded-xl bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <span
                            className={`font-label-sm text-[11px] font-bold tracking-wider uppercase ${
                              item.kickerTone === "primary" ? "text-primary" : "text-outline"
                            }`}
                          >
                            {item.kicker}
                          </span>
                          <h4 className="font-headline-sm text-[18px] text-on-surface transition-colors group-hover:text-primary">
                            {item.title}
                          </h4>
                          <p className="pt-1 font-body-md text-body-md leading-relaxed text-on-surface-variant">
                            {item.body}
                          </p>
                        </div>
                        <Ms
                          name="arrow_forward"
                          className="mt-1 text-[20px] text-outline transition-all group-hover:translate-x-1 group-hover:text-primary"
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: Contact Channels */}
        <section className="w-full bg-surface py-16">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.channels.eyebrow}
              </span>
              <h2 className="mt-1 mb-2 font-headline-xl text-headline-xl tracking-tight text-on-surface">
                {data.channels.title}
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">{data.channels.body}</p>
            </div>

            <div className="grid grid-cols-1 gap-space-md md:grid-cols-3">
              {data.channels.items.map((channel) => (
                <div
                  key={channel.id}
                  className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-lg shadow-[0px_4px_20px_-2px_rgba(23,23,23,0.03)] transition-all hover:shadow-md"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                          channel.iconTone === "primary"
                            ? "bg-primary-fixed/50 text-primary"
                            : channel.iconTone === "success"
                              ? "bg-success/15 text-[#0f5c41]"
                              : "bg-surface-container text-on-surface"
                        }`}
                      >
                        <Ms name={channel.icon} className="text-[24px]" />
                      </div>
                      {channel.badgeTone === "live" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 font-label-sm text-label-sm font-semibold text-[#0f5c41]">
                          <span className="h-2 w-2 animate-ping rounded-full bg-[#0f5c41]" />
                          {channel.badge}
                        </span>
                      ) : channel.badgeTone === "verified" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm font-medium text-on-surface-variant">
                          <Ms name="verified" className="text-[14px] text-primary" />
                          {channel.badge}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 font-label-sm text-label-sm font-medium text-on-surface-variant">
                          {channel.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mb-2 font-headline-sm text-headline-sm text-on-surface">
                      {channel.title}
                    </h3>
                    <p className="mb-6 font-body-md text-body-md leading-relaxed text-on-surface-variant">
                      {channel.body}
                    </p>
                  </div>

                  {"external" in channel && channel.external ? (
                    <a
                      href={channel.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-on-surface py-3 text-center font-label-lg text-label-lg font-semibold text-surface-container-lowest shadow-sm transition-all hover:bg-[#262626]"
                    >
                      <Ms name={channel.ctaIcon} className="text-[18px]" />
                      <span>{channel.cta}</span>
                    </a>
                  ) : channel.ctaTone === "primary" ? (
                    <Link
                      href={channel.href}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-label-lg text-label-lg font-semibold text-on-primary shadow-sm transition-all hover:bg-primary/95"
                    >
                      <Ms name={channel.ctaIcon} className="text-[18px]" />
                      <span>{channel.cta}</span>
                    </Link>
                  ) : (
                    <Link
                      href={channel.href}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-surface-container py-3 font-label-lg text-label-lg font-semibold text-on-surface transition-all hover:bg-surface-container-high"
                    >
                      <Ms name={channel.ctaIcon} className="text-[18px]" />
                      <span>{channel.cta}</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 7: Trust */}
        <section className="mb-4 w-full bg-surface-container-low py-12">
          <div className="mx-auto max-w-[1440px] px-margin-sm lg:px-margin">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {data.trust.map((pillar) => (
                <div
                  key={pillar.title}
                  className="flex items-center gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-sm"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-fixed/50 text-primary">
                    <Ms name={pillar.icon} className="text-[22px]" />
                  </div>
                  <div>
                    <h4 className="font-headline-sm text-[16px] text-on-surface">{pillar.title}</h4>
                    <p className="font-body-md text-[13px] text-on-surface-variant">{pillar.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
