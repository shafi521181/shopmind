"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { orderConfirmationDesignFixture as data } from "@/data/fixtures/order-confirmation-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

export function OrderConfirmationDesignView() {
  const [whatsappOn, setWhatsappOn] = useState(true);

  return (
    <div className="w-full bg-surface">
      {/* Intro header (Design body — no Stitch chrome) */}
      <div className="mx-auto max-w-[1240px] px-6 pt-6 lg:px-8">
        <nav className="mb-3 flex flex-wrap items-center gap-2 font-label-md text-label-md text-on-surface-variant">
          {data.breadcrumb.map((crumb, i) => (
            <span key={crumb.label} className="contents">
              {i > 0 ? <span>/</span> : null}
              {crumb.href ? (
                <Link href={crumb.href} className="transition-colors hover:text-primary">
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-on-surface">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        <p className="pb-1 font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
          {data.eyebrow}
        </p>
        <h1 className="max-w-3xl pb-2 font-headline-lg text-headline-lg tracking-tight text-on-surface">
          {data.title}
        </h1>
        <p className="max-w-3xl pb-6 font-body-md text-body-md text-on-surface">{data.intro}</p>
      </div>

      <main className="mx-auto max-w-[1240px] px-6 pt-2 pb-24 lg:px-8">
        {/* Meta strip */}
        <section className="mb-10 rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6 shadow-sm lg:p-8">
          <div className="grid grid-cols-1 gap-6 border-b border-surface-container pb-6 md:grid-cols-4">
            <div>
              <span className="mb-1 block font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                {data.meta.dateLabel}
              </span>
              <p className="font-label-lg text-label-lg font-semibold text-on-surface">
                {data.meta.date}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">{data.meta.time}</p>
            </div>
            <div>
              <span className="mb-1 block font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                {data.meta.paymentLabel}
              </span>
              <p className="font-label-lg text-label-lg font-semibold text-on-surface">
                {data.meta.payment}
              </p>
              <p className="mt-0.5 text-xs text-on-surface-variant">{data.meta.paymentNote}</p>
            </div>
            <div>
              <span className="mb-1 block font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                {data.meta.statusLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-secondary-fixed-dim bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                {data.meta.status}
              </span>
            </div>
            <div>
              <span className="mb-1 block font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                {data.meta.fulfillLabel}
              </span>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-primary">
                <Ms name="inventory_2" className="text-[14px]" />
                {data.meta.fulfill}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#order-roadmap"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-tertiary px-6 py-3 font-label-lg text-label-lg text-on-tertiary shadow-sm transition-colors hover:bg-on-surface"
              >
                <span>{data.trackCta}</span>
                <Ms name="arrow_forward" className="text-base" />
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-5 py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low"
              >
                <Ms name="picture_as_pdf" className="text-base" />
                <span>{data.invoiceCta}</span>
              </button>
            </div>
            <Link
              href={data.browseHref}
              className="group inline-flex items-center gap-1 text-sm font-semibold text-primary transition-colors hover:text-on-primary-fixed-variant"
            >
              <span>{data.browseCta}</span>
              <Ms
                name="arrow_right_alt"
                className="text-base transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left */}
          <div className="space-y-8 lg:col-span-8">
            {/* Items */}
            <section className="rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6 lg:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-surface-container pb-6">
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    {data.items.title}
                  </h2>
                  <p className="mt-0.5 text-sm text-on-surface-variant">{data.items.blurb}</p>
                </div>
                <span className="rounded bg-surface-container px-2.5 py-1 text-xs font-semibold text-on-surface-variant">
                  {data.items.badge}
                </span>
              </div>
              <div className="divide-y divide-surface-container space-y-6">
                {data.items.lines.map((line, idx) => (
                  <article
                    key={line.title}
                    className={`flex flex-col items-start gap-5 sm:flex-row ${idx === 0 ? "pt-0" : "pt-6"}`}
                  >
                    <div className="relative h-auto w-full flex-shrink-0 overflow-hidden rounded-lg border border-surface-container bg-surface-container-low sm:h-28 sm:w-28">
                      <Image
                        src={line.imageUrl}
                        alt={line.imageAlt}
                        width={112}
                        height={112}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-headline-sm text-base text-on-surface lg:text-lg">
                              {line.title}
                            </h3>
                            {line.savingsBadge ? (
                              <span className="mt-1 inline-block rounded bg-secondary-fixed px-2 py-0.5 text-[11px] font-semibold text-on-secondary-fixed">
                                {line.savingsBadge}
                              </span>
                            ) : null}
                          </div>
                          <div className="text-right">
                            <span className="font-price-display block whitespace-nowrap text-on-surface">
                              {line.price}
                            </span>
                            {line.unitNote ? (
                              <span className="text-xs text-on-surface-variant">{line.unitNote}</span>
                            ) : null}
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-on-surface-variant">{line.meta}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-xs">
                        <span className="text-on-surface-variant">
                          Quantity:{" "}
                          <strong className="font-semibold text-on-surface">{line.qty}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1 text-tertiary">
                          <Ms name={line.sealIcon} className="text-sm" />
                          {line.seal}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Delivery */}
            <section className="rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6 lg:p-8">
              <div className="mb-6 flex items-center justify-between border-b border-surface-container pb-5">
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-primary-fixed p-2 text-primary">
                    <Ms name="local_shipping" />
                  </span>
                  <div>
                    <h2 className="font-headline-sm text-headline-sm text-on-surface">
                      {data.delivery.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-on-surface-variant">{data.delivery.blurb}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-secondary-fixed bg-surface-container px-3 py-1 text-xs font-semibold text-secondary-container">
                  <Ms name="schedule" className="text-sm" />
                  {data.delivery.eta}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <span className="block font-label-md text-xs tracking-wider text-on-surface-variant uppercase">
                      {data.delivery.recipientLabel}
                    </span>
                    <p className="mt-0.5 text-base font-semibold text-on-surface">
                      {data.delivery.recipient}
                    </p>
                    <p className="mt-0.5 text-xs text-on-surface-variant">
                      {data.delivery.recipientContact}
                    </p>
                  </div>
                  <div>
                    <span className="block font-label-md text-xs tracking-wider text-on-surface-variant uppercase">
                      {data.delivery.destLabel}
                    </span>
                    <p className="mt-1 text-sm leading-relaxed font-medium text-on-surface">
                      {data.delivery.addressLines.map((line) => (
                        <span key={line} className="block">
                          {line}
                        </span>
                      ))}
                    </p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <span className="block font-label-md text-xs tracking-wider text-on-surface-variant uppercase">
                      {data.delivery.tierLabel}
                    </span>
                    <p className="mt-0.5 text-sm font-semibold text-on-surface">{data.delivery.tier}</p>
                    <p className="mt-0.5 text-xs text-on-surface-variant">{data.delivery.tierNote}</p>
                  </div>
                  <div className="rounded-lg border border-surface-container bg-surface-container-low p-3.5">
                    <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-on-surface">
                      <Ms name="gate" className="text-sm text-secondary" />
                      <span>{data.delivery.gateTitle}</span>
                    </div>
                    <p className="text-xs leading-normal text-on-surface-variant italic">
                      {data.delivery.gateNote}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Roadmap */}
            <section
              id="order-roadmap"
              className="rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6 lg:p-8"
            >
              <div className="mb-6 border-b border-surface-container pb-6">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  {data.roadmap.title}
                </h2>
                <p className="mt-0.5 text-sm text-on-surface-variant">{data.roadmap.blurb}</p>
              </div>
              <div className="relative space-y-8 pl-6 before:absolute before:top-3 before:bottom-3 before:left-3 before:w-0.5 before:bg-surface-container-high sm:pl-8 sm:before:left-4">
                {data.roadmap.steps.map((step) => (
                  <div key={step.title} className="relative flex items-start gap-4">
                    {step.state === "done" ? (
                      <span className="absolute -left-6 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-on-primary ring-4 ring-surface-container-lowest sm:-left-8">
                        <Ms name="check" className="text-[14px]" />
                      </span>
                    ) : null}
                    {step.state === "active" ? (
                      <span className="absolute -left-6 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-primary bg-surface-container-lowest ring-4 ring-surface-container-lowest sm:-left-8">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                      </span>
                    ) : null}
                    {step.state === "upcoming" ? (
                      <span className="absolute -left-6 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant ring-4 ring-surface-container-lowest sm:-left-8">
                        <span className="text-[11px] font-bold">{"n" in step ? step.n : ""}</span>
                      </span>
                    ) : null}
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <h4
                          className={`text-sm font-semibold ${
                            step.state === "upcoming" ? "text-on-surface-variant" : "text-on-surface"
                          }`}
                        >
                          {step.title}
                        </h4>
                        {step.state === "done" ? (
                          <span className="text-xs font-semibold text-primary">{step.time}</span>
                        ) : null}
                        {step.state === "active" ? (
                          <span className="rounded bg-primary-fixed px-2 py-0.5 text-xs font-semibold text-primary">
                            {step.time}
                          </span>
                        ) : null}
                        {step.state === "upcoming" ? (
                          <span
                            className={`text-xs ${
                              step.n === "4"
                                ? "font-semibold text-on-surface"
                                : "text-on-surface-variant"
                            }`}
                          >
                            {step.time}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                        {step.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right */}
          <div className="space-y-6 lg:col-span-4">
            <section className="rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6 shadow-sm">
              <h3 className="border-b border-surface-container pb-4 font-headline-sm text-lg text-on-surface">
                {data.summary.title}
              </h3>
              <div className="space-y-3 border-b border-surface-container py-4 text-sm">
                {data.summary.rows.map((row) => (
                  <div key={row.label} className="flex justify-between text-on-surface-variant">
                    <span className={"icon" in row && row.icon ? "flex items-center gap-1" : ""}>
                      <span>{row.label}</span>
                      {"icon" in row && row.icon ? (
                        <Ms name={row.icon} className="text-xs" />
                      ) : null}
                    </span>
                    <span
                      className={
                        row.tone === "secondary"
                          ? "font-medium text-secondary"
                          : row.tone === "free"
                            ? "text-xs font-medium tracking-wide text-primary uppercase"
                            : row.tone === "muted"
                              ? "text-on-surface-variant"
                              : "font-medium text-on-surface"
                      }
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
              <div className="py-4">
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="font-label-lg text-base font-bold text-on-surface">
                    {data.summary.totalLabel}
                  </span>
                  <span className="font-headline-sm text-2xl font-bold text-on-surface">
                    {data.summary.total}
                  </span>
                </div>
                <span className="block text-xs text-on-surface-variant">{data.summary.totalNote}</span>
              </div>
              <div className="mt-2 flex items-center gap-2 rounded-lg bg-primary-fixed p-3 text-xs font-medium text-primary">
                <Ms name="loyalty" className="text-base" />
                <span>{data.summary.savingsBanner}</span>
              </div>
            </section>

            <section className="rounded-xl border border-surface-container-highest bg-surface-container-low p-6">
              <div className="flex items-start gap-3">
                <span className="flex flex-shrink-0 rounded-lg bg-surface-container p-2 text-secondary">
                  <Ms name="payments" />
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-on-surface">
                    {data.paymentTerms.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                    {data.paymentTerms.bodyBefore}
                    <strong>{data.paymentTerms.amount}</strong>
                    {data.paymentTerms.bodyAfter}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6">
              <h4 className="mb-4 text-sm font-semibold text-on-surface">
                {data.notifications.title}
              </h4>
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ms name="sms" className="text-sm text-primary" />
                    <span className="text-on-surface">{data.notifications.sms}</span>
                  </div>
                  <span className="font-semibold text-primary">{data.notifications.smsStatus}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ms name="mark_email_read" className="text-sm text-primary" />
                    <span className="text-on-surface">{data.notifications.email}</span>
                  </div>
                  <span className="text-on-surface-variant">{data.notifications.emailStatus}</span>
                </div>
                <div className="flex items-center justify-between border-t border-surface-container pt-2">
                  <div className="flex items-center gap-2">
                    <Ms name="chat" className="text-sm text-on-surface-variant" />
                    <span className="text-on-surface">{data.notifications.whatsapp}</span>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={whatsappOn}
                      onChange={(e) => setWhatsappOn(e.target.checked)}
                    />
                    <div className="peer h-4 w-8 rounded-full bg-surface-container-highest after:absolute after:top-[2px] after:left-[2px] after:h-3 after:w-3 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none" />
                  </label>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-surface-container-highest bg-surface-container-lowest p-6">
              <div className="mb-2 flex items-center gap-2">
                <Ms name="support_agent" className="text-base text-primary" />
                <h4 className="text-sm font-semibold text-on-surface">{data.support.title}</h4>
              </div>
              <p className="mb-4 text-xs leading-relaxed text-on-surface-variant">
                {data.support.body}
              </p>
              <div className="space-y-2.5">
                <a
                  href={data.support.phoneHref}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-surface-container bg-surface-container-low px-4 py-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container"
                >
                  <Ms name="call" className="text-sm" />
                  <span>{data.support.phone}</span>
                </a>
                <button
                  type="button"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-surface-container bg-surface-container-low px-4 py-2.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-container"
                >
                  <Ms name="forum" className="text-sm" />
                  <span>{data.support.chat}</span>
                </button>
              </div>
              <div className="mt-4 space-y-2 border-t border-surface-container pt-4">
                <button
                  type="button"
                  className="flex w-full items-center justify-between text-left text-xs text-primary hover:underline"
                >
                  <span>{data.support.modify}</span>
                  <Ms name="edit" className="text-xs" />
                </button>
                <button
                  type="button"
                  className="flex w-full items-center justify-between text-left text-xs text-error hover:underline"
                >
                  <span>{data.support.cancel}</span>
                  <Ms name="close" className="text-xs" />
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
