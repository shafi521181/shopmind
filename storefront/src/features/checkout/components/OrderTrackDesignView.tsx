"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { orderTrackingDesignFixture as data } from "@/data/fixtures/order-tracking-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

function ChipIcon({ kind }: { kind: "barcode" | "package" | "currency" | "clock" }) {
  if (kind === "barcode") {
    return (
      <svg fill="currentColor" height="20px" viewBox="0 0 256 256" width="20px" xmlns="http://www.w3.org/2000/svg">
        <path d="M232,48V88a8,8,0,0,1-16,0V56H184a8,8,0,0,1,0-16h40A8,8,0,0,1,232,48ZM72,200H40V168a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H72a8,8,0,0,0,0-16Zm152-40a8,8,0,0,0-8,8v32H184a8,8,0,0,0,0,16h40a8,8,0,0,0,8-8V168A8,8,0,0,0,224,160ZM32,96a8,8,0,0,0,8-8V56H72a8,8,0,0,0,0-16H32a8,8,0,0,0-8,8V88A8,8,0,0,0,32,96ZM80,80a8,8,0,0,0-8,8v80a8,8,0,0,0,16,0V88A8,8,0,0,0,80,80Zm104,88V88a8,8,0,0,0-16,0v80a8,8,0,0,0,16,0ZM144,80a8,8,0,0,0-8,8v80a8,8,0,0,0,16,0V88A8,8,0,0,0,144,80Zm-32,0a8,8,0,0,0-8,8v80a8,8,0,0,0,16,0V88A8,8,0,0,0,112,80Z" />
      </svg>
    );
  }
  if (kind === "package") {
    return (
      <svg fill="currentColor" height="20px" viewBox="0 0 256 256" width="20px" xmlns="http://www.w3.org/2000/svg">
        <path d="M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.34,44-29.77,16.3-80.35-44ZM128,120,47.66,76l33.9-18.56,80.34,44ZM40,90l80,43.78v85.79L40,175.82Zm176,85.78h0l-80,43.79V133.82l32-17.51V152a8,8,0,0,0,16,0V107.55L216,90v85.77Z" />
      </svg>
    );
  }
  if (kind === "currency") {
    return (
      <svg fill="currentColor" height="20px" viewBox="0 0 256 256" width="20px" xmlns="http://www.w3.org/2000/svg">
        <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm40-68a28,28,0,0,1-28,28h-4v8a8,8,0,0,1-16,0v-8H104a8,8,0,0,1,0-16h36a12,12,0,0,0,0-24H116a28,28,0,0,1,0-56h4V72a8,8,0,0,1,16,0v8h16a8,8,0,0,1,0,16H116a12,12,0,0,0,0,24h24A28,28,0,0,1,168,148Z" />
      </svg>
    );
  }
  return (
    <svg fill="currentColor" height="20px" viewBox="0 0 256 256" width="20px" xmlns="http://www.w3.org/2000/svg">
      <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm64-88a8,8,0,0,1-8,8H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48A8,8,0,0,1,192,128Z" />
    </svg>
  );
}

export function OrderTrackDesignView() {
  const [copied, setCopied] = useState(false);
  const [channels, setChannels] = useState(() =>
    Object.fromEntries(data.notifications.map((n) => [n.key, n.checked])) as Record<
      (typeof data.notifications)[number]["key"],
      boolean
    >,
  );

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(data.orderRef);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="w-full bg-surface">
      {/* Design hero strip (Stitch topnav chrome excluded) */}
      <div
        className="relative flex w-full flex-col overflow-x-hidden bg-[#f9f9fb]"
        style={{ fontFamily: '"Be Vietnam Pro", "Noto Sans", sans-serif' }}
      >
        <div className="flex flex-1 justify-center px-6 py-5 lg:px-40">
          <div className="flex w-full max-w-[960px] flex-1 flex-col xl:max-w-[1280px]">
            <div className="flex flex-wrap gap-2 p-4">
              {data.breadcrumb.map((crumb, i) => (
                <span key={crumb.label} className="contents">
                  {i > 0 ? (
                    <span className="text-base font-medium leading-normal text-[#605492]">/</span>
                  ) : null}
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="text-base font-medium leading-normal text-[#605492]"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-base font-medium leading-normal text-[#110f1a]">
                      {crumb.label}
                    </span>
                  )}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-3 p-4">
              <div className="flex min-w-72 flex-col gap-3">
                <p className="text-4xl font-black leading-tight tracking-[-0.033em] text-[#110f1a]">
                  {data.title}
                </p>
                <p className="text-base font-normal leading-normal text-[#605492]">{data.intro}</p>
              </div>
              <button
                type="button"
                onClick={copyRef}
                className="flex h-10 max-w-[480px] min-w-[84px] cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-[#eae8f2] px-4 text-sm font-bold leading-normal tracking-[0.015em] text-[#110f1a]"
              >
                <span className="truncate">{copied ? "Copied" : data.copyCta}</span>
              </button>
            </div>

            <div className="flex gap-3 overflow-x-hidden p-3">
              {data.chips.map((chip) => (
                <div
                  key={chip.label}
                  className="flex h-8 shrink-0 items-center justify-center gap-x-2 rounded-lg bg-[#eae8f2] pr-4 pl-2"
                >
                  <div className="text-[#110f1a]">
                    <ChipIcon kind={chip.kind} />
                  </div>
                  <p className="text-sm font-medium leading-normal text-[#110f1a]">{chip.label}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 p-4">
              <div className="flex justify-between gap-6">
                <p className="text-base font-medium leading-normal text-[#110f1a]">
                  {data.progress.label}
                </p>
                <p className="text-sm font-normal leading-normal text-[#110f1a]">
                  {data.progress.percent}%
                </p>
              </div>
              <div className="rounded bg-[#d6d2e5]">
                <div
                  className="h-2 rounded bg-[#5534d9]"
                  style={{ width: `${data.progress.percent}%` }}
                />
              </div>
              <p className="text-sm font-normal leading-normal text-[#605492]">{data.progress.stage}</p>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1360px] px-6 pt-2 pb-24 lg:px-12">
        {/* Overview HUD */}
        <div className="mb-8 rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-surface-container pb-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-3 animate-ping rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold tracking-widest text-primary uppercase">
                {data.hud.live}
              </span>
              <span className="text-xs text-on-surface-variant">{data.hud.sync}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-surface-container px-2.5 py-1 text-xs font-semibold text-tertiary">
                {data.hud.hub}
              </span>
              <span className="rounded bg-primary-fixed px-2.5 py-1 text-xs font-semibold text-on-primary-fixed">
                {data.hud.tier}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6 pt-5 md:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-xs font-medium tracking-wider text-on-surface-variant uppercase">
                Order Reference
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-sm font-bold text-on-surface">{data.orderRef}</span>
                <button
                  type="button"
                  onClick={copyRef}
                  title="Copy ID"
                  className="text-primary hover:text-primary-container"
                >
                  <Ms name="content_copy" className="text-[16px]" />
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium tracking-wider text-on-surface-variant uppercase">
                Order Placed
              </p>
              <p className="mt-1 text-sm font-semibold text-on-surface">{data.hud.placed}</p>
            </div>
            <div>
              <p className="text-xs font-medium tracking-wider text-on-surface-variant uppercase">
                Fulfillment State
              </p>
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                <span className="size-1.5 rounded-full bg-emerald-600" />
                {data.hud.fulfill}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium tracking-wider text-on-surface-variant uppercase">
                Payment Method
              </p>
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
                <span>{data.hud.paymentDue}</span>
              </div>
            </div>
            <div className="lg:col-span-2">
              <p className="text-xs font-medium tracking-wider text-on-surface-variant uppercase">
                Guaranteed Window
              </p>
              <div className="mt-1 flex items-center gap-2">
                <Ms name="electric_moped" className="text-[20px] text-primary" />
                <p className="text-sm font-bold text-on-surface">
                  {data.hud.window}{" "}
                  <span className="text-xs font-normal text-on-surface-variant">
                    {data.hud.windowNote}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left column */}
          <div className="space-y-8 lg:col-span-8">
            {/* Lifecycle */}
            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm md:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-surface-container pb-4">
                <div>
                  <h3 className="font-headline-md text-2xl font-bold text-on-surface">
                    {data.lifecycle.title}
                  </h3>
                  <p className="mt-0.5 text-sm text-on-surface-variant">{data.lifecycle.blurb}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-fixed-dim bg-primary-fixed/60 px-3 py-1.5 text-xs font-semibold text-on-primary-fixed">
                  <Ms name="verified" className="text-[16px] text-primary" />
                  {data.lifecycle.seal}
                </span>
              </div>

              <div className="relative space-y-8 pl-3 before:absolute before:top-3 before:bottom-3 before:left-[19px] before:w-[2px] before:bg-surface-container-high md:pl-6 md:before:left-[31px]">
                {data.lifecycle.milestones.map((step) => {
                  if (step.state === "active") {
                    return (
                      <div key={step.title} className="relative flex items-start gap-4 md:gap-6">
                        <div className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-container text-white shadow-md ring-4 ring-primary-fixed md:size-10">
                          <span
                            className="material-symbols-outlined animate-spin text-base md:text-lg"
                            style={{ animationDuration: "4s" }}
                          >
                            {step.icon}
                          </span>
                        </div>
                        <div className="flex-1 rounded-xl border border-primary-fixed-dim/60 bg-surface-container-low p-4 shadow-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-primary px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                                Active Milestone
                              </span>
                              <h4 className="text-sm font-bold text-on-surface md:text-base">
                                {step.title}
                              </h4>
                            </div>
                            <span className="text-xs font-bold text-primary">{step.time}</span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-on-surface md:text-sm">
                            {step.body}
                          </p>
                          <div className="mt-4 flex items-center justify-between border-t border-outline-variant/40 pt-3">
                            <div className="flex items-center gap-2">
                              <Ms name="inventory_2" className="text-[18px] text-primary" />
                              <span className="text-xs font-medium text-on-surface-variant">
                                {step.boxLabel}
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-primary">{step.eta}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const opacity =
                    step.state === "upcoming" && "opacity" in step ? step.opacity : "";

                  return (
                    <div
                      key={step.title}
                      className={`relative flex items-start gap-4 md:gap-6 ${opacity}`}
                    >
                      <div
                        className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-surface-container-lowest md:size-10 ${
                          step.state === "done"
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-surface-container-high text-on-surface-variant"
                        }`}
                      >
                        <Ms name={step.icon} className="text-base md:text-lg" />
                      </div>
                      <div className="flex-1 pt-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h4
                            className={`text-sm md:text-base ${
                              step.state === "done"
                                ? "font-bold text-on-surface"
                                : "font-semibold text-on-surface"
                            }`}
                          >
                            {step.title}
                          </h4>
                          <span className="text-xs font-medium text-on-surface-variant">
                            {step.time}
                          </span>
                        </div>
                        <p
                          className={`text-xs text-on-surface-variant md:text-sm ${
                            step.state === "done" ? "mt-1" : "mt-0.5"
                          }`}
                        >
                          {"serialHighlight" in step && step.serialHighlight ? (
                            <>
                              Serial numbers verified for Sony WH-1000XM5 (
                              <span className="font-mono text-tertiary">{step.serialHighlight}</span>
                              ) and full tactile leather patina check passed for Tannery 1952
                              Daypack.
                            </>
                          ) : (
                            step.body
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Courier */}
            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm md:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-surface-container pb-4">
                <div>
                  <h3 className="font-headline-md text-xl font-bold text-on-surface">
                    {data.courier.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-on-surface-variant">{data.courier.blurb}</p>
                </div>
                <span className="rounded bg-surface-container px-2.5 py-1 text-xs font-semibold text-tertiary">
                  {data.courier.fleet}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="flex items-start gap-4 rounded-xl border border-outline-variant/40 bg-surface-container-low p-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-full border-2 border-primary-fixed">
                    <Image
                      src={data.courier.imageUrl}
                      alt={data.courier.imageAlt}
                      width={64}
                      height={64}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-bold text-on-surface">{data.courier.name}</h4>
                      <Ms
                        name="verified"
                        className="text-[16px] text-primary"
                        // title via aria
                      />
                    </div>
                    <p className="font-mono text-xs text-on-surface-variant">{data.courier.id}</p>
                    <div className="flex items-center gap-1 text-xs text-tertiary">
                      <Ms name="star" className="text-[14px] text-amber-600" />
                      <span className="font-semibold text-on-surface">{data.courier.rating}</span>
                      <span>{data.courier.ratingNote}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg bg-primary-container px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-primary"
                      >
                        <Ms name="phone_in_talk" className="text-[14px]" />
                        Direct Call
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg bg-surface-container px-3 py-1 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-high"
                      >
                        <Ms name="chat" className="text-[14px]" />
                        Direct SMS
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between space-y-4 rounded-xl border border-outline-variant/40 bg-surface-container-low p-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-on-surface-variant uppercase">
                      Assigned Vehicle
                    </p>
                    <p className="mt-1 text-sm font-bold text-on-surface">{data.courier.vehicle}</p>
                    <p className="mt-0.5 font-mono text-xs text-on-surface-variant">
                      {data.courier.reg}
                    </p>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-3">
                    <div>
                      <span className="block text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                        Handover Safety PIN
                      </span>
                      <span className="font-mono text-lg font-bold tracking-widest text-primary">
                        {data.courier.pin}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="inline-block rounded bg-surface-container px-2 py-0.5 text-[11px] text-tertiary">
                        {data.courier.pinHint}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-surface-container pt-4 text-center md:grid-cols-4">
                {data.courier.telemetry.map((row) => (
                  <div
                    key={row.label}
                    className="rounded border border-surface-container bg-surface-bright p-2"
                  >
                    <span className="block text-[11px] text-on-surface-variant">{row.label}</span>
                    <span
                      className={`text-xs font-bold ${
                        row.tone === "emerald"
                          ? "text-emerald-700"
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
            </section>

            {/* Feed */}
            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm md:p-8">
              <div className="mb-4 flex items-center justify-between border-b border-surface-container pb-4">
                <h3 className="font-headline-md text-xl font-bold text-on-surface">
                  {data.feed.title}
                </h3>
                <span className="font-mono text-xs text-on-surface-variant">{data.feed.sync}</span>
              </div>
              <div className="space-y-4">
                {data.feed.entries.map((entry, i) => (
                  <div
                    key={entry.time}
                    className={`flex items-start gap-4 ${
                      i < data.feed.entries.length - 1
                        ? "border-b border-surface-container-high/40 pb-3"
                        : ""
                    }`}
                  >
                    <span
                      className={`w-16 shrink-0 pt-0.5 font-mono text-xs font-bold ${
                        entry.tone === "primary" ? "text-primary" : "text-tertiary"
                      }`}
                    >
                      {entry.time}
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-on-surface">{entry.place}</p>
                      <p className="text-xs text-on-surface-variant">{entry.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Controls */}
            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
              <h4 className="mb-4 text-xs font-bold tracking-wider text-on-surface-variant uppercase">
                Contextual Order Controls
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {data.controls.map((ctrl) => (
                  <button
                    key={ctrl.title}
                    type="button"
                    className={`group flex items-center justify-between rounded-lg border p-3.5 text-left transition ${
                      ctrl.danger
                        ? "border-error/30 bg-red-50/50 hover:bg-red-50"
                        : "border-outline-variant/60 bg-surface-container-low hover:bg-surface-container"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Ms
                        name={ctrl.icon}
                        className={
                          ctrl.danger
                            ? "text-error"
                            : "text-tertiary group-hover:text-primary"
                        }
                      />
                      <div>
                        <p
                          className={`text-xs font-bold ${ctrl.danger ? "text-error" : "text-on-surface"}`}
                        >
                          {ctrl.title}
                        </p>
                        <p
                          className={`text-[11px] ${ctrl.danger ? "text-error/80" : "text-on-surface-variant"}`}
                        >
                          {ctrl.blurb}
                        </p>
                      </div>
                    </div>
                    <Ms
                      name="arrow_forward"
                      className={`text-[18px] ${ctrl.danger ? "text-error" : "text-outline"}`}
                    />
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Right column */}
          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-orange-50/50 p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <span className="inline-flex items-center gap-1.5 rounded bg-amber-200/60 px-2.5 py-1 text-xs font-bold tracking-wider text-amber-900 uppercase">
                  <Ms name="payments" className="text-[16px]" />
                  Payment on Delivery
                </span>
                <span className="text-xs font-semibold text-amber-900/70">Unpaid</span>
              </div>
              <div className="mt-4">
                <span className="block text-xs font-medium text-on-surface-variant">
                  Total Amount Due to Courier
                </span>
                <div className="mt-0.5 flex items-baseline gap-1">
                  <span className="font-sans text-3xl font-extrabold tracking-tight text-on-surface">
                    {data.payment.amount}
                  </span>
                  <span className="text-xs text-on-surface-variant">{data.payment.note}</span>
                </div>
              </div>
              <div className="mt-4 space-y-2 border-t border-amber-200/60 pt-4">
                <p className="text-xs font-semibold text-on-surface">
                  Supported Doorstep Settlement Options:
                </p>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  {data.payment.methods.map((method) => (
                    <div
                      key={method.label}
                      className="flex flex-col items-center gap-1 rounded border border-amber-200/60 bg-white/80 p-2 font-medium text-on-surface"
                    >
                      <Ms name={method.icon} className="text-[18px] text-tertiary" />
                      {method.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between border-b border-surface-container pb-3">
                <div>
                  <h4 className="font-headline-md text-lg font-bold text-on-surface">
                    {data.package.title}
                  </h4>
                  <p className="text-xs text-on-surface-variant">{data.package.blurb}</p>
                </div>
                <span className="font-mono text-xs font-bold text-primary">{data.package.pkgId}</span>
              </div>
              <div className="space-y-4">
                {data.package.lines.map((line) => (
                  <div key={line.title} className="flex items-center gap-3">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container">
                      <Image
                        src={line.imageUrl}
                        alt={line.imageAlt}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h5 className="truncate text-xs font-bold text-on-surface">{line.title}</h5>
                      <p className="text-[11px] text-on-surface-variant">{line.meta}</p>
                      <p className="mt-0.5 text-xs font-bold text-on-surface">
                        {line.price}{" "}
                        <span className="text-xs font-normal text-on-surface-variant">
                          {line.qty}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1.5 border-t border-surface-container pt-4 text-xs text-on-surface-variant">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="font-medium text-on-surface">{data.package.subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>VIP Courier Freight (Gulshan-2)</span>
                  <span className="font-bold text-emerald-700">{data.package.freight}</span>
                </div>
                <div className="flex justify-between border-t border-surface-container pt-1 text-sm font-bold text-on-surface">
                  <span>Payable on Arrival</span>
                  <span>{data.package.payable}</span>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
              <div className="mb-3 flex items-center gap-2 border-b border-surface-container pb-3">
                <Ms name="location_on" className="text-[20px] text-primary" />
                <h4 className="font-headline-md text-base font-bold text-on-surface">
                  Delivery Destination
                </h4>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <p className="text-sm font-bold text-on-surface">{data.destination.name}</p>
                  {data.destination.lines.map((line, i) => (
                    <p
                      key={line}
                      className={`text-on-surface-variant ${i === 0 ? "mt-0.5" : ""} ${
                        i === data.destination.lines.length - 1 ? "font-mono" : ""
                      }`}
                    >
                      {line}
                    </p>
                  ))}
                </div>
                <div className="space-y-1 rounded-lg border border-outline-variant/40 bg-surface-container-low p-3">
                  <span className="flex items-center gap-1.5 font-semibold text-on-surface">
                    <Ms name="lock" className="text-[16px] text-tertiary" />
                    Security Gate Protocol:
                  </span>
                  <p className="text-on-surface-variant italic">{data.destination.gate}</p>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
              <div className="mb-3 flex items-center justify-between border-b border-surface-container pb-3">
                <h4 className="font-headline-md text-base font-bold text-on-surface">
                  Notification Channels
                </h4>
                <span className="text-xs font-semibold text-emerald-700">Active</span>
              </div>
              <div className="space-y-3">
                {data.notifications.map((n) => (
                  <label
                    key={n.key}
                    className="flex cursor-pointer items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <Ms name={n.icon} className={`text-[18px] ${n.iconClass}`} />
                      <div>
                        <p className="font-semibold text-on-surface">{n.title}</p>
                        <p className="text-[11px] text-on-surface-variant">{n.blurb}</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={channels[n.key]}
                      onChange={(e) =>
                        setChannels((prev) => ({ ...prev, [n.key]: e.target.checked }))
                      }
                      className="size-4 rounded border-outline text-primary focus:ring-primary"
                    />
                  </label>
                ))}
              </div>
            </section>

            <div className="rounded-xl border border-outline-variant/60 bg-surface-container-high p-5 text-center shadow-sm">
              <div className="mb-2 inline-flex size-10 items-center justify-center rounded-full bg-primary-fixed text-primary">
                <Ms name="support_agent" className="text-[20px]" />
              </div>
              <h5 className="font-headline-md text-sm font-bold text-on-surface">
                {data.support.title}
              </h5>
              <p className="mt-1 mb-4 text-xs leading-relaxed text-on-surface-variant">
                {data.support.blurb}
              </p>
              <div className="space-y-2">
                <a
                  href={data.support.phoneHref}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-on-surface py-2.5 text-xs font-bold text-surface transition-colors hover:bg-tertiary"
                >
                  <Ms name="call" className="text-[16px]" />
                  {data.support.phone}
                </a>
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant/80 bg-surface-container-lowest py-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface"
                >
                  <Ms name="forum" className="text-[16px]" />
                  {data.support.chat}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
