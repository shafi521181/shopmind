"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { contactDesignFixture as data } from "@/data/fixtures/contact-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

export function ContactDesignView() {
  const [category, setCategory] = useState("general");
  const [prefChannel, setPrefChannel] = useState("email");
  const [charCount, setCharCount] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [attachmentOn, setAttachmentOn] = useState(true);

  async function copyText(text: string, kind: "email" | "address") {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === "email") {
        setCopiedEmail(true);
        setTimeout(() => setCopiedEmail(false), 1600);
      } else {
        setCopiedAddress(true);
        setTimeout(() => setCopiedAddress(false), 1600);
      }
    } catch {
      /* clipboard may be blocked */
    }
  }

  return (
    <main className="min-h-[calc(100vh-28rem)] w-full bg-surface">
      <div className="flex w-full flex-col">
        {/* Top strip */}
        <section className="w-full border-b-0 bg-surface-container-low py-space-sm">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-space-sm px-margin font-label-md text-label-md text-on-surface-variant md:flex-row md:items-center">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2">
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
            <div className="hidden items-center gap-space-md text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase lg:flex">
              {data.anchors.map((a, i) => (
                <span key={a.href} className="contents">
                  {i > 0 ? <span className="text-outline-variant">·</span> : null}
                  <a
                    href={a.href}
                    className="flex items-center gap-1 transition-colors hover:text-primary"
                  >
                    <span className="font-mono text-primary-container">{a.n}</span> {a.label}
                  </a>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Hero */}
        <section className="relative w-full overflow-hidden bg-surface pt-space-xl pb-space-xl">
          <div className="mx-auto max-w-[1440px] px-margin">
            <div className="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
              <div className="flex flex-col gap-space-md pr-0 lg:col-span-7 lg:pr-space-lg">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary-container" />
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                    {data.hero.eyebrow}
                  </span>
                </div>
                <h1 className="font-headline-2xl text-headline-2xl leading-[1.08] tracking-tight text-on-surface">
                  {data.hero.titleLead}
                  <br />
                  <span className="font-serif font-normal text-tertiary italic">
                    {data.hero.titleItalic}
                  </span>
                </h1>
                <p className="max-w-xl font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
                  {data.hero.body}
                </p>
                <div className="flex flex-wrap items-center gap-space-md pt-space-sm">
                  <a
                    href="#smart-form"
                    className="inline-flex items-center justify-center rounded-full bg-on-surface px-8 py-3.5 font-label-lg text-label-lg text-on-primary shadow-sm transition-all duration-200 hover:bg-tertiary"
                  >
                    {data.hero.primaryCta}
                  </a>
                  <a
                    href="#pathways"
                    className="inline-flex items-center gap-2 rounded-full bg-surface-container-high px-6 py-3.5 font-label-lg text-label-lg text-on-surface transition-all duration-200 hover:bg-surface-container-highest"
                  >
                    <span>{data.hero.secondaryCta}</span>
                    <Ms name="south" className="text-[18px]" />
                  </a>
                </div>
                <div className="flex items-center gap-space-md pt-space-md">
                  <div className="flex items-center gap-2 rounded-full bg-surface-container px-3 py-1.5 font-label-sm text-label-sm text-on-surface">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-secondary-container" />
                    <span>{data.hero.status}</span>
                  </div>
                  <span className="font-label-sm text-label-sm text-outline">{data.hero.response}</span>
                </div>
              </div>
              <div className="relative lg:col-span-5">
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface-container shadow-xl">
                  <Image
                    src={data.hero.imageUrl}
                    alt={data.hero.imageAlt}
                    fill
                    priority
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 40vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-on-surface/80 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-space-lg text-on-primary">
                    <div className="flex items-center gap-2">
                      <Ms name="desk" className="text-[18px] text-primary-fixed" />
                      <span className="font-label-sm text-label-sm font-semibold tracking-wider text-primary-fixed uppercase">
                        {data.hero.overlayEyebrow}
                      </span>
                    </div>
                    <p className="font-headline-sm text-headline-sm text-on-primary">
                      {data.hero.overlayTitle}
                    </p>
                    <p className="font-label-md text-label-md text-surface-container-high">
                      {data.hero.overlayAddress}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pathways */}
        <section className="w-full bg-surface-container-low py-space-xl" id="pathways">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-lg px-margin">
            <div className="flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
              <div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                  {data.pathways.eyebrow}
                </span>
                <h2 className="mt-1 font-headline-xl text-headline-xl text-on-surface">
                  {data.pathways.title}
                </h2>
              </div>
              <p className="max-w-md font-body-md text-body-md text-on-surface-variant">
                {data.pathways.blurb}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
              {data.pathways.cards.map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col justify-between rounded-xl bg-surface-container-lowest p-space-lg shadow-sm transition-shadow duration-300 hover:shadow-md"
                >
                  <div className="flex flex-col gap-space-md">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                        card.iconTone === "primary"
                          ? "bg-primary-fixed text-primary"
                          : card.iconTone === "secondary"
                            ? "bg-secondary-fixed text-secondary"
                            : card.iconTone === "tertiary"
                              ? "bg-surface-container-high text-tertiary"
                              : "bg-surface-container-highest text-on-surface"
                      }`}
                    >
                      <Ms name={card.icon} className="text-[24px]" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-headline-sm text-headline-sm text-on-surface">
                        {card.title}
                      </h3>
                      <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                        {card.body}
                      </p>
                    </div>
                  </div>
                  <div className="pt-space-lg">
                    <a
                      href={card.href}
                      className={`inline-flex items-center gap-1.5 font-label-lg text-label-lg font-semibold transition-colors ${
                        card.ctaTone === "primary"
                          ? "text-primary hover:text-primary-container"
                          : card.ctaTone === "secondary"
                            ? "text-secondary hover:text-on-secondary-container"
                            : card.ctaTone === "tertiary"
                              ? "text-tertiary hover:text-on-surface"
                              : "text-on-surface hover:text-primary"
                      }`}
                    >
                      <span>{card.cta}</span>
                      <Ms name="arrow_forward" className="text-[16px]" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Channels */}
        <section className="w-full bg-surface py-space-xl">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-lg px-margin">
            <div className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.channels.eyebrow}
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">
                {data.channels.title}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
              {data.channels.items.map((ch) => (
                <div
                  key={ch.eyebrow}
                  className="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container p-space-lg shadow-sm"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-label-sm text-label-sm font-semibold tracking-wider uppercase ${
                          ch.eyebrowTone === "primary"
                            ? "text-primary"
                            : ch.eyebrowTone === "secondary"
                              ? "text-secondary"
                              : "text-outline"
                        }`}
                      >
                        {ch.eyebrow}
                      </span>
                      <Ms
                        name={ch.icon}
                        className={`text-[18px] ${
                          ch.eyebrowTone === "primary"
                            ? "text-primary"
                            : ch.eyebrowTone === "secondary"
                              ? "text-secondary"
                              : "text-outline"
                        }`}
                      />
                    </div>
                    <span className="break-all font-label-lg text-label-lg font-bold text-on-surface">
                      {ch.value}
                    </span>
                    <p className="font-body-md text-body-md text-on-surface-variant">{ch.body}</p>
                  </div>
                  {ch.actionKind === "copy" ? (
                    <button
                      type="button"
                      onClick={() => copyText(ch.copyValue ?? "", "email")}
                      className="w-full rounded-full bg-surface-container-lowest px-3 py-2 text-center font-label-sm text-label-sm font-semibold text-on-surface shadow-sm transition-colors hover:bg-surface-bright"
                    >
                      {copiedEmail ? "Copied to Clipboard!" : ch.action}
                    </button>
                  ) : (
                    <a
                      href={ch.href}
                      target={ch.actionKind === "link" ? "_blank" : undefined}
                      rel={ch.actionKind === "link" ? "noopener noreferrer" : undefined}
                      className={`inline-block w-full rounded-full px-3 py-2 text-center font-label-sm text-label-sm font-semibold shadow-sm transition-colors ${
                        ch.actionTone === "primary"
                          ? "bg-primary text-on-primary hover:bg-primary-container"
                          : ch.actionTone === "secondary"
                            ? "bg-secondary-container text-on-secondary-container hover:opacity-90"
                            : "bg-surface-container-lowest text-on-surface hover:bg-surface-bright"
                      }`}
                    >
                      {ch.action}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Smart form */}
        <section className="w-full bg-surface-container-low py-space-xl" id="smart-form">
          <div className="mx-auto max-w-[1440px] px-margin">
            <div className="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
              <div className="flex flex-col gap-space-lg pr-0 lg:col-span-5 lg:pr-space-md">
                <div className="flex flex-col gap-2">
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                    {data.form.eyebrow}
                  </span>
                  <h2 className="font-headline-xl text-headline-xl leading-tight text-on-surface">
                    {data.form.title}
                    <br />
                    {data.form.titleLine2}
                  </h2>
                  <p className="mt-2 font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                    {data.form.body}
                  </p>
                </div>
                <div className="flex flex-col gap-space-sm">
                  {data.form.assurances.map((item) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-space-sm rounded-xl bg-surface-container-lowest p-space-md shadow-sm"
                    >
                      <Ms
                        name={item.icon}
                        className={`mt-0.5 text-[22px] ${
                          item.iconTone === "primary"
                            ? "text-primary"
                            : item.iconTone === "secondary"
                              ? "text-secondary"
                              : "text-on-surface"
                        }`}
                      />
                      <div className="flex flex-col">
                        <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                          {item.title}
                        </span>
                        <span className="font-body-md text-body-md text-on-surface-variant">
                          {item.body}
                        </span>
                        {item.links ? (
                          <div className="mt-2 flex items-center gap-space-md font-label-sm text-label-sm font-semibold">
                            {item.links.map((l) => (
                              <Link
                                key={l.label}
                                href={l.href}
                                className={`flex items-center gap-1 hover:underline ${
                                  l.tone === "secondary" ? "text-secondary" : "text-primary"
                                }`}
                              >
                                {l.label} <Ms name="arrow_forward" className="text-[14px]" />
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-space-lg rounded-xl bg-surface-container-lowest p-space-xl shadow-md lg:col-span-7">
                <div className="flex flex-col gap-1">
                  <span className="font-label-sm text-label-sm tracking-widest text-outline uppercase">
                    {data.form.cardEyebrow}
                  </span>
                  <h3 className="font-headline-lg text-headline-lg text-on-surface">
                    {data.form.cardTitle}
                  </h3>
                </div>
                <form
                  className="flex flex-col gap-space-md"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSubmitted(true);
                  }}
                  onReset={() => {
                    setCharCount(0);
                    setSubmitted(false);
                    setCategory("general");
                    setPrefChannel("email");
                  }}
                >
                  <div className="flex flex-col gap-2">
                    <label className="font-label-sm text-label-sm font-semibold tracking-wider text-on-surface uppercase">
                      Select Department / Category
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {data.form.categories.map((c) => (
                        <label key={c.id} className="cursor-pointer">
                          <input
                            className="peer sr-only"
                            type="radio"
                            name="inquiry_category"
                            value={c.id}
                            checked={category === c.id}
                            onChange={() => setCategory(c.id)}
                          />
                          <span className="inline-block rounded-full bg-surface-container px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-all peer-checked:bg-primary-container peer-checked:text-on-primary">
                            {c.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-space-md md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="font-label-sm text-label-sm font-semibold text-on-surface"
                        htmlFor="full_name"
                      >
                        Full Name *
                      </label>
                      <input
                        id="full_name"
                        required
                        type="text"
                        placeholder="e.g. Tanvir Ahmed Chowdhury"
                        className="w-full rounded-lg bg-surface-container-low px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-outline transition-all focus:bg-surface-bright focus:ring-2 focus:ring-primary-container/20 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        className="font-label-sm text-label-sm font-semibold text-on-surface"
                        htmlFor="work_email"
                      >
                        Professional / Work Email *
                      </label>
                      <input
                        id="work_email"
                        required
                        type="email"
                        placeholder="e.g. t.chowdhury@acme.com.bd"
                        className="w-full rounded-lg bg-surface-container-low px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-outline transition-all focus:bg-surface-bright focus:ring-2 focus:ring-primary-container/20 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-space-md md:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          className="font-label-sm text-label-sm font-semibold text-on-surface"
                          htmlFor="mobile_number"
                        >
                          Mobile Number
                        </label>
                        <span className="font-label-sm text-[11px] text-outline">
                          Format: 017XX-XXXXXX
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <span className="inline-flex select-none items-center rounded-lg bg-surface-container px-3 font-label-md text-label-md font-semibold text-on-surface">
                          +880 (BD)
                        </span>
                        <input
                          id="mobile_number"
                          type="tel"
                          placeholder="01712-345678"
                          className="w-full rounded-lg bg-surface-container-low px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-outline transition-all focus:bg-surface-bright focus:ring-2 focus:ring-primary-container/20 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="font-label-sm text-label-sm font-semibold text-on-surface">
                        Preferred Response Medium
                      </label>
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        {[
                          { id: "email", label: "Email" },
                          { id: "whatsapp", label: "WhatsApp" },
                          { id: "call", label: "Phone" },
                        ].map((ch) => (
                          <label
                            key={ch.id}
                            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-surface-container-low p-2 transition-colors hover:bg-surface-container"
                          >
                            <input
                              type="radio"
                              name="pref_channel"
                              value={ch.id}
                              checked={prefChannel === ch.id}
                              onChange={() => setPrefChannel(ch.id)}
                              className="text-primary focus:ring-primary"
                            />
                            <span className="font-label-sm text-label-sm font-medium text-on-surface">
                              {ch.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      className="font-label-sm text-label-sm font-semibold text-on-surface"
                      htmlFor="subject_line"
                    >
                      Subject Line *
                    </label>
                    <input
                      id="subject_line"
                      required
                      type="text"
                      placeholder="e.g. Corporate Procurement of 25 Sony XM5 Units for Annual Executive Gala"
                      className="w-full rounded-lg bg-surface-container-low px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-outline transition-all focus:bg-surface-bright focus:ring-2 focus:ring-primary-container/20 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        className="font-label-sm text-label-sm font-semibold text-on-surface"
                        htmlFor="message_body"
                      >
                        Detailed Message *
                      </label>
                      <span className="font-label-sm text-label-sm text-outline">
                        {charCount} / 1000
                      </span>
                    </div>
                    <textarea
                      id="message_body"
                      required
                      maxLength={1000}
                      rows={5}
                      onChange={(e) => setCharCount(e.target.value.length)}
                      placeholder="Please outline quantity expectations, delivery timeline in Dhaka, billing entity specifications, or artisanal craft samples required..."
                      className="w-full resize-y rounded-lg bg-surface-container-low p-4 font-body-md text-body-md text-on-surface placeholder:text-outline transition-all focus:bg-surface-bright focus:ring-2 focus:ring-primary-container/20 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-label-sm text-label-sm font-semibold text-on-surface">
                      Attachments (Optional)
                    </label>
                    <div className="flex flex-col items-center justify-between gap-space-sm rounded-xl bg-surface-container-low p-4 md:flex-row">
                      <div className="flex items-center gap-space-sm">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container text-outline">
                          <Ms name="upload_file" className="text-[20px]" />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-label-sm text-label-sm font-medium text-on-surface">
                            Upload RFP, purchase list, or supplier portfolio
                          </span>
                          <span className="font-label-sm text-[11px] text-outline">
                            Accepts PDF, XLSX, ZIP up to 25MB
                          </span>
                        </div>
                      </div>
                      {attachmentOn ? (
                        <div className="flex items-center gap-2 rounded-full bg-surface-container-highest px-3 py-1 font-label-sm text-label-sm font-semibold text-on-surface">
                          <Ms name="check_circle" className="text-[14px] text-primary" />
                          <span>{data.form.attachmentChip}</span>
                          <button
                            type="button"
                            aria-label="Remove attachment"
                            onClick={() => setAttachmentOn(false)}
                            className="ml-1 transition-colors hover:text-error"
                          >
                            ×
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-start gap-2 pt-1">
                    <input
                      id="consent_check"
                      required
                      type="checkbox"
                      className="mt-1 rounded text-primary focus:ring-primary"
                    />
                    <label
                      htmlFor="consent_check"
                      className="font-body-md text-body-md leading-relaxed text-on-surface-variant"
                    >
                      {data.form.consent}
                    </label>
                  </div>

                  <div className="flex items-center gap-space-md pt-space-sm">
                    <button
                      type="submit"
                      className="flex items-center gap-2 rounded-full bg-primary-container px-8 py-3.5 font-label-lg text-label-lg text-on-primary shadow-sm transition-opacity hover:opacity-95"
                    >
                      <Ms name="send" className="text-[18px]" />
                      <span>Transmit Inquiry</span>
                    </button>
                    <button
                      type="reset"
                      className="rounded-full bg-surface-container px-6 py-3.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high"
                    >
                      Clear Fields
                    </button>
                  </div>

                  {submitted ? (
                    <div className="flex items-center gap-3 rounded-xl bg-surface-container-highest p-space-md">
                      <Ms name="task_alt" className="text-[24px] text-primary" />
                      <div className="flex flex-col">
                        <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                          {data.form.successTitle}
                        </span>
                        <span className="font-body-md text-body-md text-on-surface-variant">
                          {data.form.successBody}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* B2B */}
        <section className="w-full bg-surface py-space-xl" id="corporate-b2b">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-xl px-margin">
            <div className="flex flex-col justify-between gap-space-md lg:flex-row lg:items-end">
              <div className="flex max-w-2xl flex-col gap-2">
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-secondary uppercase">
                  {data.b2b.eyebrow}
                </span>
                <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.b2b.title}</h2>
                <p className="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                  {data.b2b.body}
                </p>
              </div>
              <div className="flex items-center gap-space-sm">
                <a
                  href="#"
                  className="flex items-center gap-2 rounded-full bg-surface-container-highest px-6 py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-high"
                >
                  <Ms name="download" className="text-[18px]" />
                  <span>{data.b2b.catalogCta}</span>
                </a>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
              {data.b2b.pillars.map((p) => (
                <div
                  key={p.title}
                  className="flex flex-col gap-space-sm rounded-xl bg-surface-container-low p-space-lg"
                >
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full ${
                      p.iconTone === "secondary"
                        ? "bg-secondary-fixed text-secondary"
                        : p.iconTone === "primary"
                          ? "bg-primary-fixed text-primary"
                          : "bg-surface-container-highest text-on-surface"
                    }`}
                  >
                    <Ms name={p.icon} className="text-[20px]" />
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{p.title}</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">{p.body}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-space-md rounded-xl bg-surface-container-low p-space-lg">
              <div className="flex flex-col justify-between gap-space-xs md:flex-row md:items-center">
                <div>
                  <span className="font-label-sm text-label-sm font-semibold tracking-wider text-outline uppercase">
                    {data.b2b.tableEyebrow}
                  </span>
                  <h4 className="font-headline-sm text-headline-sm text-on-surface">
                    {data.b2b.tableTitle}
                  </h4>
                </div>
                <span className="rounded-full bg-secondary-fixed px-3 py-1 font-label-sm text-label-sm font-semibold text-on-secondary-fixed">
                  {data.b2b.tierBadge}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="font-label-sm text-label-sm tracking-wider text-outline uppercase">
                      <th className="px-3 py-2.5">Item Description</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Quantity</th>
                      <th className="px-3 py-2.5">Customization</th>
                      <th className="px-3 py-2.5 text-right">Unit B2B Allocation</th>
                      <th className="px-3 py-2.5 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="font-body-md text-body-md text-on-surface">
                    {data.b2b.rows.map((row) => (
                      <tr key={row.item} className="bg-surface-container-lowest">
                        <td className="px-3 py-3 font-semibold">{row.item}</td>
                        <td className="px-3 py-3 text-on-surface-variant">{row.category}</td>
                        <td className="px-3 py-3 font-mono">{row.qty}</td>
                        <td className="px-3 py-3 text-on-surface-variant">
                          <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm text-label-sm">
                            {row.custom}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono">{row.unit}</td>
                        <td className="px-3 py-3 text-right font-mono font-semibold">{row.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col items-center justify-between gap-space-sm pt-space-sm md:flex-row">
                <div className="flex items-center gap-2 font-label-sm text-label-sm text-outline">
                  <Ms name="info" className="text-[16px] text-secondary" />
                  <span>{data.b2b.note}</span>
                </div>
                <div className="flex items-center gap-space-md">
                  <div className="text-right">
                    <span className="block font-label-sm text-label-sm text-outline">
                      {data.b2b.batchLabel}
                    </span>
                    <span className="font-price-display text-price-display font-bold text-on-surface">
                      {data.b2b.batchTotal}
                    </span>
                  </div>
                  <a
                    href="#smart-form"
                    className="rounded-full bg-secondary-container px-6 py-2.5 font-label-sm text-label-sm font-semibold text-on-secondary-container transition-opacity hover:opacity-90"
                  >
                    {data.b2b.quoteCta}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Supplier */}
        <section className="w-full bg-surface-container-low py-space-xl" id="supplier-alliance">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-lg px-margin">
            <div className="flex max-w-3xl flex-col gap-2">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.supplier.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">
                {data.supplier.title}
              </h2>
              <p className="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
                {data.supplier.body}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
              {data.supplier.criteria.map((c) => (
                <div
                  key={c.n}
                  className="flex flex-col gap-space-sm rounded-xl bg-surface-container-lowest p-space-lg shadow-sm"
                >
                  <div className="flex items-center justify-between text-outline">
                    <span className="font-mono font-label-sm text-label-sm font-bold">{c.n}</span>
                    <Ms name={c.icon} className="text-[20px] text-primary" />
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{c.title}</h3>
                  <p className="font-body-md text-body-md text-on-surface-variant">{c.body}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container p-space-lg md:flex-row">
              <div className="flex items-center gap-space-md">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-fixed text-primary">
                  <Ms name="assignment" className="text-[20px]" />
                </div>
                <div className="flex flex-col">
                  <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                    {data.supplier.bannerTitle}
                  </span>
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    {data.supplier.bannerBody}
                  </span>
                </div>
              </div>
              <a
                href="#smart-form"
                className="shrink-0 rounded-full bg-primary px-6 py-2.5 font-label-md text-label-md font-semibold text-on-primary transition-colors hover:bg-primary-container"
              >
                {data.supplier.bannerCta}
              </a>
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="w-full bg-surface py-space-xl" id="atelier-location">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-lg px-margin">
            <div className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.location.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">
                {data.location.title}
              </h2>
            </div>
            <div className="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
              <div className="flex flex-col gap-space-lg lg:col-span-5">
                <div className="flex flex-col gap-space-sm">
                  <span className="font-label-sm text-label-sm font-semibold tracking-wider text-outline uppercase">
                    {data.location.suiteEyebrow}
                  </span>
                  <h3 className="font-headline-md text-headline-md text-on-surface">
                    {data.location.suiteTitle}
                  </h3>
                  <p className="font-body-lg text-body-lg font-medium text-on-surface-variant">
                    {data.location.address}
                  </p>
                </div>
                <div className="flex flex-col gap-space-sm">
                  <div className="flex items-start gap-3">
                    <Ms name="schedule" className="mt-0.5 text-[20px] text-primary" />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md font-semibold text-on-surface">
                        {data.location.hoursTitle}
                      </span>
                      <span className="font-body-md text-body-md text-on-surface-variant">
                        {data.location.hours}
                      </span>
                      <span className="font-label-sm text-label-sm font-medium text-secondary">
                        {data.location.hoursNote}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Ms name="security" className="mt-0.5 text-[20px] text-primary" />
                    <div className="flex flex-col">
                      <span className="font-label-md text-label-md font-semibold text-on-surface">
                        {data.location.securityTitle}
                      </span>
                      <span className="font-body-md text-body-md text-on-surface-variant">
                        {data.location.securityBody}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-space-sm pt-space-xs">
                  <a
                    href="https://maps.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-full bg-on-surface px-5 py-2.5 font-label-sm text-label-sm font-semibold text-on-primary transition-colors hover:bg-tertiary"
                  >
                    <Ms name="map" className="text-[16px]" />
                    <span>Open in Google Maps</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => copyText(data.location.copyAddress, "address")}
                    className="rounded-full bg-surface-container px-5 py-2.5 font-label-sm text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
                  >
                    {copiedAddress ? "Address Copied!" : "Copy Postal Address"}
                  </button>
                  <a
                    href="#smart-form"
                    className="rounded-full bg-primary-fixed px-5 py-2.5 font-label-sm text-label-sm font-semibold text-on-primary-fixed transition-colors hover:bg-primary-fixed-dim"
                  >
                    Request Appointment
                  </a>
                </div>
              </div>
              <div className="lg:col-span-7">
                <div
                  className="relative h-[400px] w-full overflow-hidden rounded-xl bg-surface-container-high bg-cover bg-center shadow-md"
                  style={{ backgroundImage: `url('${data.location.mapImageUrl}')` }}
                >
                  <div className="absolute inset-0 flex flex-col justify-between bg-surface-container-low/90 p-space-lg backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-full bg-surface-container-lowest px-3 py-1.5 shadow-sm">
                        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-primary" />
                        <span className="font-label-sm text-label-sm font-bold text-on-surface">
                          {data.location.mapBadge}
                        </span>
                      </div>
                      <div className="rounded bg-surface-container-lowest px-3 py-1 font-mono text-[11px] text-outline">
                        {data.location.coords}
                      </div>
                    </div>
                    <div className="my-auto flex flex-col items-center justify-center gap-space-sm text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-primary shadow-xl ring-4 ring-primary-fixed">
                        <Ms name="storefront" className="text-[32px]" />
                      </div>
                      <div className="max-w-xs rounded-lg bg-surface-container-lowest p-3 shadow-lg">
                        <span className="font-headline-sm text-headline-sm block text-on-surface">
                          {data.location.mapTitle}
                        </span>
                        <span className="mt-0.5 block font-label-sm text-label-sm text-on-surface-variant">
                          {data.location.mapSubtitle}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between font-label-sm text-label-sm text-outline">
                      <span className="flex items-center gap-1">
                        <Ms name="water" className="text-[16px]" /> {data.location.mapLeft}
                      </span>
                      <span className="flex items-center gap-1">
                        <Ms name="local_parking" className="text-[16px]" /> {data.location.mapRight}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="w-full bg-surface-container-low py-space-xl" id="contact-faq">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-lg px-margin">
            <div className="flex max-w-2xl flex-col gap-1">
              <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary-container uppercase">
                {data.faq.eyebrow}
              </span>
              <h2 className="font-headline-xl text-headline-xl text-on-surface">{data.faq.title}</h2>
              <p className="font-body-md text-body-md text-on-surface-variant">{data.faq.blurb}</p>
            </div>
            <div className="flex max-w-4xl flex-col gap-space-sm">
              {data.faq.items.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl bg-surface-container-lowest p-space-md shadow-sm [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer items-center justify-between font-headline-sm text-headline-sm text-on-surface">
                    <span>{item.q}</span>
                    <Ms
                      name="expand_more"
                      className="text-outline transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <div className="mt-space-md pt-space-sm font-body-md text-body-md leading-relaxed text-on-surface-variant">
                    {item.trackHref ? (
                      <>
                        For existing orders requiring rider dispatch modifications, immediate address
                        changes, or live GPS telemetry, please visit our{" "}
                        <Link
                          href={item.trackHref}
                          className="font-semibold text-primary underline"
                        >
                          Order Tracking Suite
                        </Link>{" "}
                        or contact the WhatsApp Hotline (+880 1712 345678) directly for immediate
                        sub-minute attention.
                      </>
                    ) : (
                      item.a
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Trust bar */}
        <section className="w-full bg-surface-container py-space-lg">
          <div className="mx-auto max-w-[1440px] px-margin">
            <div className="grid grid-cols-2 gap-gutter text-center md:grid-cols-4 md:text-left">
              {data.trust.map((t) => (
                <div key={t.title} className="flex items-center gap-space-sm">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm ${
                      t.iconTone === "secondary"
                        ? "text-secondary"
                        : t.iconTone === "primary-container"
                          ? "text-primary-container"
                          : t.iconTone === "neutral"
                            ? "text-on-surface"
                            : "text-primary"
                    }`}
                  >
                    <Ms name={t.icon} className="text-[20px]" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-md text-label-md font-semibold text-on-surface">
                      {t.title}
                    </span>
                    <span className="font-label-sm text-[11px] text-outline">{t.subtitle}</span>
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
