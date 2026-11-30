"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { blogDetailsDesignFixture as data } from "@/data/fixtures/blog-details-design";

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

function SectionMark({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-center gap-space-xs font-mono text-xs font-bold tracking-wider text-primary uppercase">
      <span>
        {n} / 06
      </span>
      <span className="h-[1px] w-8 bg-primary" />
      <span>{label}</span>
    </div>
  );
}

export function BlogDetailsDesignView() {
  const [progress, setProgress] = useState(14);
  const [activeSection, setActiveSection] = useState("section-1");
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [newsletterOk, setNewsletterOk] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");

  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const pct = Math.min(100, Math.max(0, (scrollTop / Math.max(docHeight, 1)) * 100));
      setProgress(pct);

      const scrollPos = window.scrollY + 200;
      for (const item of data.toc) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.offsetTop <= scrollPos && el.offsetTop + el.offsetHeight > scrollPos) {
          setActiveSection(item.id);
          break;
        }
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      /* ignore */
    }
  };

  return (
    <main className="min-h-[calc(100vh-20rem)] w-full bg-surface">
      <div className="relative flex w-full flex-col selection:bg-primary-fixed selection:text-on-primary-fixed">
        {/* Reading progress — top-0 under StorefrontShell (Design used top-20 for Stitch nav) */}
        <div
          className="pointer-events-none fixed top-0 right-0 left-0 z-40 h-1 bg-surface-container"
          id="reading-progress-track"
        >
          <div
            className="h-full bg-primary-container transition-all duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Header & hero */}
        <section className="w-full px-margin-sm pt-space-xl pb-space-lg lg:px-margin">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-space-lg">
            <div className="flex flex-wrap items-center justify-between gap-space-sm">
              <nav className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
                {data.breadcrumb.map((crumb, i) => (
                  <span key={crumb.label} className="contents">
                    {i > 0 ? <span className="text-outline-variant">/</span> : null}
                    {crumb.href ? (
                      <Link href={crumb.href} className="transition-colors hover:text-primary">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="max-w-[260px] truncate font-semibold text-on-surface md:max-w-none">
                        {crumb.label}
                      </span>
                    )}
                  </span>
                ))}
              </nav>
              <div className="flex items-center gap-2 rounded-full bg-primary-fixed px-space-sm py-1 font-label-sm text-label-sm font-bold tracking-wider text-on-primary-fixed uppercase">
                <Ms name="verified" className="text-[15px]" filled />
                {data.reviewBadge}
              </div>
            </div>

            <div className="grid grid-cols-1 items-end gap-space-md lg:grid-cols-12 lg:gap-gutter">
              <div className="space-y-space-sm lg:col-span-9">
                <div className="flex items-center gap-space-sm">
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                    {data.category}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-outline-variant" />
                  <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                    {data.monograph}
                  </span>
                </div>
                <h1 className="max-w-4xl font-headline-2xl text-headline-2xl leading-[1.08] tracking-tight text-on-surface">
                  {data.title}
                </h1>
                <p className="max-w-3xl pt-space-xs font-body-xl text-body-xl leading-relaxed text-on-surface-variant">
                  {data.intro}
                </p>
              </div>
              <div className="flex items-start justify-between gap-space-sm pb-1 lg:col-span-3 lg:flex-col lg:items-end">
                <div className="flex flex-col lg:text-right">
                  <span className="font-label-sm text-label-sm tracking-wider text-on-surface-variant uppercase">
                    {data.provenanceLabel}
                  </span>
                  <span className="font-label-lg text-label-lg font-semibold text-on-surface">
                    {data.provenanceValue}
                  </span>
                </div>
                <div className="flex items-center gap-space-xs rounded-lg bg-surface-container-high px-space-sm py-1.5 text-on-surface">
                  <Ms name="verified_user" className="text-[18px] text-primary" />
                  <span className="font-label-sm text-label-sm font-semibold">{data.nbrBadge}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-space-md rounded-xl bg-surface-container-low p-space-md pt-space-sm">
              <div className="flex items-center gap-space-md">
                <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-full bg-surface-container-high">
                  <Image
                    src={data.author.thumbUrl}
                    alt={data.author.thumbAlt}
                    width={48}
                    height={48}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-space-xs">
                    <span className="font-label-lg text-label-lg font-bold text-on-surface">
                      {data.author.name}
                    </span>
                    <Ms name="check_circle" className="text-[16px] text-primary" filled />
                  </div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    {data.author.role}
                  </span>
                </div>
                <div className="hidden items-center gap-space-xs pl-space-md font-label-md text-label-md text-on-surface-variant md:flex">
                  <span>{data.author.date}</span>
                  <span>·</span>
                  <span>{data.author.read}</span>
                  <span>·</span>
                  <span className="font-medium text-primary">{data.author.verified}</span>
                </div>
              </div>
              <div className="flex items-center gap-space-sm">
                <button
                  type="button"
                  onClick={() => setAudioPlaying((v) => !v)}
                  className={`group flex items-center gap-space-xs rounded-full px-space-md py-2 text-on-primary shadow-sm transition-all ${
                    audioPlaying
                      ? "bg-primary-container"
                      : "bg-primary hover:bg-primary-container"
                  }`}
                >
                  <Ms
                    name={audioPlaying ? "pause_circle" : "volume_up"}
                    className="text-[18px] transition-transform group-hover:scale-110"
                  />
                  <span className="font-label-md text-label-md font-semibold">
                    {audioPlaying
                      ? "Playing Atelier Voice (0:14 / 6:00)"
                      : "Listen (6m Audio)"}
                  </span>
                </button>
                <button
                  type="button"
                  title="Bookmark Article"
                  className="rounded-full bg-surface-container-lowest p-2 text-on-surface shadow-sm transition-colors hover:text-primary"
                >
                  <Ms name="bookmark" className="text-[20px]" />
                </button>
                <button
                  type="button"
                  title="Share Piece"
                  onClick={copyUrl}
                  className="rounded-full bg-surface-container-lowest p-2 text-on-surface shadow-sm transition-colors hover:text-primary"
                >
                  <Ms name="share" className="text-[20px]" />
                </button>
              </div>
            </div>

            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl shadow-xl lg:aspect-[21/9]">
              <Image
                src={data.hero.imageUrl}
                alt={data.hero.imageAlt}
                fill
                priority
                className="object-cover"
                sizes="100vw"
              />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-inverse-surface/80 via-transparent to-transparent p-space-md lg:p-space-lg">
                <div className="flex w-full flex-col justify-between gap-space-sm text-inverse-on-surface sm:flex-row sm:items-center">
                  <p className="max-w-xl font-label-md text-label-md text-tertiary-fixed-dim">
                    {data.hero.caption}
                  </p>
                  <div className="flex items-center gap-space-xs rounded-full bg-inverse-surface/60 px-3 py-1.5 font-mono text-xs tracking-widest text-primary-fixed-dim uppercase backdrop-blur-md">
                    <span>{data.hero.lat}</span>
                    <span>·</span>
                    <span>{data.hero.long}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-zone editorial */}
        <section className="w-full px-margin-sm pb-space-xl lg:px-margin">
          <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 gap-space-lg lg:grid-cols-12 lg:gap-gutter">
            {/* Left TOC */}
            <aside className="relative hidden lg:col-span-2 lg:block">
              <div className="sticky top-28 flex flex-col gap-space-lg">
                <div className="space-y-space-sm">
                  <div className="flex items-center justify-between pb-space-xs">
                    <span className="font-label-sm text-label-sm font-bold tracking-widest text-on-surface-variant uppercase">
                      Index
                    </span>
                    <span className="font-label-sm text-label-sm font-mono text-primary">
                      06 Sections
                    </span>
                  </div>
                  <nav className="flex flex-col space-y-1">
                    {data.toc.map((item) => {
                      const active = activeSection === item.id;
                      return (
                        <a
                          key={item.id}
                          href={`#${item.id}`}
                          className={`group flex items-start gap-space-xs rounded px-space-xs py-1.5 font-label-md text-label-md transition-colors ${
                            active
                              ? "bg-primary-fixed/30 font-semibold text-primary"
                              : "text-on-surface-variant hover:text-on-surface"
                          }`}
                        >
                          <span
                            className={`font-mono text-xs ${active ? "opacity-75" : "opacity-50"}`}
                          >
                            {item.n}
                          </span>
                          <span className="leading-snug">{item.label}</span>
                        </a>
                      );
                    })}
                  </nav>
                </div>

                <div className="space-y-space-xs rounded-xl bg-surface-container p-space-md">
                  <div className="flex items-center gap-space-xs text-primary">
                    <Ms name="workspace_premium" className="text-[20px]" />
                    <span className="font-label-sm text-label-sm font-bold tracking-wider uppercase">
                      Atelier Standard
                    </span>
                  </div>
                  <p className="font-body-md text-body-md text-xs leading-relaxed text-on-surface-variant">
                    {data.atelierStandard}
                  </p>
                  <div className="flex items-center justify-between pt-space-xs font-label-sm text-label-sm font-semibold text-on-surface">
                    <span>NBR Code</span>
                    <span className="font-mono text-xs">{data.nbrCode}</span>
                  </div>
                </div>

                <div className="space-y-space-xs">
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-on-surface-variant uppercase">
                    Dispatch Piece
                  </span>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={copyUrl}
                      className="flex w-full items-center justify-between rounded-lg bg-surface-container-lowest px-space-sm py-2 text-left font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container"
                    >
                      <span className="flex items-center gap-2">
                        <Ms name="link" className="text-[16px] text-on-surface-variant" />
                        <span>Copy Monograph URL</span>
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">⌘C</span>
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg bg-surface-container-lowest px-space-sm py-2 text-left font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container"
                    >
                      <span className="flex items-center gap-2">
                        <Ms name="chat" className="text-[16px] text-secondary" />
                        <span>WhatsApp Concierge</span>
                      </span>
                      <Ms name="north_east" className="text-[14px] text-on-surface-variant" />
                    </button>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between rounded-lg bg-surface-container-lowest px-space-sm py-2 text-left font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container"
                    >
                      <span className="flex items-center gap-2">
                        <Ms name="picture_as_pdf" className="text-[16px] text-primary" />
                        <span>AirDrop Archival PDF</span>
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant">14MB</span>
                    </button>
                  </div>
                </div>
              </div>
            </aside>

            {/* Center article */}
            <article className="flex flex-col gap-space-xl lg:col-span-7">
              <section className="scroll-mt-28 space-y-space-md" id="section-1">
                <SectionMark n="01" label="Spatial Resonance" />
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  The Architecture of Quiet
                </h2>
                <div className="space-y-space-md pt-space-xs font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  <p>
                    <span className="float-left pr-3 pt-1 font-headline-2xl text-[4.5rem] leading-[0.8] font-normal text-primary">
                      D
                    </span>
                    haka possesses one of the world&apos;s most intricate acoustic fingerprints. Step
                    onto a cantilevered balcony overlooking Banani 11 at eleven in the morning, and
                    the decibel meter registers a rich tapestry: the crisp metallic ping of
                    cast-brass rickshaw bells, the subterranean low-frequency idle of compressed
                    natural gas buses, and during late July, the torrential percussion of tropical
                    monsoon sheets crashing against floor-to-ceiling curtain walls.
                  </p>
                  <p>
                    To work with profound concentration in this climate does not demand total sensory
                    deprivation. Complete acoustic deadening produces an unnatural vacuum—an anechoic
                    unease known to raise cortisol levels and trigger auditory fatigue within forty
                    minutes. Rather, true acoustic luxury lies in intentional dampening: transforming
                    high-velocity municipal chaos into an ambient, rhythmic hum that recedes behind
                    creative intent.
                  </p>
                </div>
                <figure className="relative my-space-lg overflow-hidden rounded-2xl bg-surface-container p-space-lg">
                  <div className="pointer-events-none absolute -right-6 -bottom-8 select-none text-on-surface opacity-5">
                    <Ms name="format_quote" className="text-[160px]" />
                  </div>
                  <blockquote className="relative z-10 font-headline-lg text-headline-lg leading-snug text-on-surface italic">
                    “{data.quote}”
                  </blockquote>
                  <figcaption className="mt-space-md flex items-center gap-space-sm font-label-md text-label-md text-on-surface-variant">
                    <span className="h-[2px] w-6 bg-primary-container" />
                    <span>
                      <span className="font-bold text-on-surface">{data.quoteAttr}</span>,{" "}
                      {data.quoteRole}
                    </span>
                  </figcaption>
                </figure>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  When we designed the Gulshan Sound Atelier in late 2025, our first architectural
                  directive was material mass. Concrete and glass transmit low frequencies with
                  uncanny velocity. To counter this, we introduced three-inch aged Chittagong teak
                  baffle structures coupled with unbleached natural jute tapestries woven in Tangail.
                  The outcome was a space where human speech remains intimate and warm, yet traffic
                  spillover is lowered by a remarkable twenty-four decibels before active noise
                  reduction even powers on.
                </p>
              </section>

              <section className="scroll-mt-28 space-y-space-md" id="section-2">
                <SectionMark n="02" label="Acoustic Attenuation in Metros" />
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  Active Phase Cancellation Meets Passive Lambskin Isolation
                </h2>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  The modern executive workspace cannot rely solely on drywalls and architectural
                  sound locks. Deep cognitive focus necessitates a personal acoustic perimeter. Here,
                  the silver Sony WH-1000XM5 represents an engineering watershed. Operating via
                  Sony&apos;s proprietary Integrated Processor V1 alongside the HD Noise Cancelling
                  Processor QN1, the system computes phase-inverted counter-waves across eight
                  discrete microphones.
                </p>
                <div className="space-y-space-md rounded-2xl bg-surface-container-low p-space-md shadow-sm lg:p-space-lg">
                  <div className="flex flex-wrap items-center justify-between gap-space-xs">
                    <div>
                      <h3 className="font-headline-sm text-headline-sm text-on-surface">
                        Atelier Lab Benchmark: Ambient Attenuation Profile
                      </h3>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">
                        Measured sound suppression (dB) from Dhaka baseline (86 dB ambient) across
                        auditory spectrum.
                      </p>
                    </div>
                    <div className="flex items-center gap-space-md font-label-sm text-label-sm">
                      <span className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full bg-primary" /> Sony XM5 ANC Active
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full bg-outline-variant" /> Passive Seal Only
                      </span>
                    </div>
                  </div>
                  <div className="w-full overflow-hidden">
                    <svg
                      className="h-48 w-full"
                      fill="none"
                      preserveAspectRatio="none"
                      viewBox="0 0 600 180"
                    >
                      <line
                        className="text-surface-container-highest"
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        x1="0"
                        x2="600"
                        y1="30"
                        y2="30"
                      />
                      <line
                        className="text-surface-container-highest"
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        x1="0"
                        x2="600"
                        y1="75"
                        y2="75"
                      />
                      <line
                        className="text-surface-container-highest"
                        stroke="currentColor"
                        strokeDasharray="3 3"
                        x1="0"
                        x2="600"
                        y1="120"
                        y2="120"
                      />
                      <line
                        className="text-surface-container-highest"
                        stroke="currentColor"
                        x1="0"
                        x2="600"
                        y1="165"
                        y2="165"
                      />
                      <text className="fill-current font-mono text-[10px] text-outline" x="5" y="26">
                        -40 dB
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="5" y="71">
                        -30 dB
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="5" y="116">
                        -15 dB
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="5" y="160">
                        0 dB (Ref)
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="60" y="178">
                        100 Hz (CNG Idle)
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="210" y="178">
                        500 Hz (Monsoon Rain)
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="380" y="178">
                        1 kHz (Vocal Range)
                      </text>
                      <text className="fill-current font-mono text-[10px] text-outline" x="510" y="178">
                        4 kHz (Brass Bells)
                      </text>
                      <path
                        className="fill-primary-fixed/30"
                        d="M 60 155 Q 120 40, 210 32 T 380 48 T 550 25 L 550 165 L 60 165 Z"
                      />
                      <path
                        className="text-outline"
                        d="M 60 162 C 140 155, 220 135, 300 115 C 380 95, 460 70, 550 50"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="2"
                      />
                      <path
                        className="text-primary"
                        d="M 60 155 Q 120 40, 210 32 T 380 48 T 550 25"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="3"
                      />
                      <circle
                        className="fill-surface stroke-primary"
                        cx="210"
                        cy="32"
                        r="5"
                        strokeWidth="2.5"
                      />
                      <circle
                        className="fill-surface stroke-primary"
                        cx="550"
                        cy="25"
                        r="5"
                        strokeWidth="2.5"
                      />
                    </svg>
                  </div>
                  <div className="grid grid-cols-2 gap-space-xs pt-space-xs text-center font-mono sm:grid-cols-4">
                    {data.attenuation.map((row) => (
                      <div key={row.label} className="rounded bg-surface-container p-2">
                        <span className="block text-[11px] text-on-surface-variant uppercase">
                          {row.label}
                        </span>
                        <span className="text-headline-sm font-bold text-primary">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  Unlike synthetic closed foam cups that trap humidity in tropical sub-tropical
                  summers, the XM5’s newly developed soft-fit synthetic leather relieves clamping
                  pressure across the temporal bones. The seal forms naturally around eyeglasses
                  without air leakage—vital for maintaining the sub-200Hz seal where Dhaka’s
                  generator hum and low-frequency road harmonics reside.
                </p>
              </section>

              <div className="my-space-md grid grid-cols-1 gap-space-md md:grid-cols-2">
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-container shadow-sm">
                  <Image
                    src={data.splitImages.teakUrl}
                    alt={data.splitImages.teakAlt}
                    fill
                    className="object-cover"
                    sizes="(max-width:768px) 100vw, 40vw"
                  />
                </div>
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-container shadow-sm">
                  <Image
                    src={data.splitImages.headphonesUrl}
                    alt={data.splitImages.headphonesAlt}
                    fill
                    className="object-cover"
                    sizes="(max-width:768px) 100vw, 40vw"
                  />
                </div>
              </div>

              <section className="scroll-mt-28 space-y-space-md" id="section-3">
                <SectionMark n="03" label="Organic Substrates" />
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  Natural Materials &amp; Resonance: Chittagong Teak &amp; Mirpur Clay
                </h2>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  Mass-manufactured laminate furniture introduces harsh mechanical reflections into
                  the near-field listening boundary. Solid seasoned Chittagong teak (
                  <em>Tectona grandis</em>), harvested from sustainably managed plantation tracts in
                  the Hill Tracts and aged for minimum five years, possesses an internal fibrous
                  density that acts as an organic sound sink.
                </p>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  Similarly, lighting must not vibrate or produce electromagnetic coil whine. The
                  fluted ceramic lamp from Studio Dhaka Living is thrown by master artisans in Mirpur
                  utilizing dense alluvial river clay. The mass of the ceramic pedestal completely
                  grounds high-frequency vibrations from desktop computer cooling fans, while the
                  diffused 2700K phosphor array eliminates screen-reflection glare across matte
                  retina surfaces.
                </p>
              </section>

              <section className="scroll-mt-28 space-y-space-md" id="section-4">
                <SectionMark n="04" label="Context Transition" />
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  The Commute-to-Desk Continuum
                </h2>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  For the patron navigating the forty-minute transit between Uttara and Gulshan
                  Avenue, mental clarity is fragile. The transition from chauffeured vehicular
                  transit to the writing desk must be frictionless. The auto-wear sensor and
                  multi-point Bluetooth pairing of the XM5 allows uninterrupted playback: moving
                  seamlessly from an acoustic monograph podcast in transit to dual-monitor
                  workstation analytics upon arrival.
                </p>
                <p className="font-body-xl text-body-xl leading-[1.85] text-on-surface">
                  When placed onto the Studio Neat American Walnut Perch at end-of-day, the headphones
                  gently break the circuit, signaling to the brain the decisive conclusion of
                  deliberate thought.
                </p>
              </section>

              <section className="scroll-mt-28 space-y-space-md" id="section-5">
                <SectionMark n="05" label="Studio Checklist" />
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  The Golden Rule of Spatial Ergonomics
                </h2>
                <div className="grid grid-cols-1 gap-space-md pt-space-xs md:grid-cols-3">
                  {data.ergonomics.map((card) => (
                    <div
                      key={card.title}
                      className="flex flex-col justify-between rounded-xl bg-surface-container p-space-md"
                    >
                      <div>
                        <span className="font-headline-sm text-headline-sm font-bold text-primary">
                          {card.n}
                        </span>
                        <h4 className="pt-2 font-label-lg text-label-lg font-bold text-on-surface">
                          {card.title}
                        </h4>
                        <p className="pt-1 font-body-md text-body-md text-xs text-on-surface-variant">
                          {card.body}
                        </p>
                      </div>
                      <span className="mt-3 font-mono text-[11px] text-outline">{card.meta}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="scroll-mt-28 space-y-space-md" id="section-6">
                <SectionMark n="06" label="Curatorial Verdict" />
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  Atelier Evaluation &amp; Investment Guidance
                </h2>
                <div className="space-y-space-md rounded-2xl bg-surface-container-high p-space-lg">
                  <div className="flex items-center justify-between pb-space-xs">
                    <span className="font-label-lg text-label-lg font-bold tracking-wider text-on-surface uppercase">
                      ShopMind Atelier Rating
                    </span>
                    <div className="flex items-center gap-1 text-secondary">
                      <Ms name="star" className="text-[18px]" filled />
                      <Ms name="star" className="text-[18px]" filled />
                      <Ms name="star" className="text-[18px]" filled />
                      <Ms name="star" className="text-[18px]" filled />
                      <Ms name="star_half" className="text-[18px]" filled />
                      <span className="ml-1 font-headline-sm text-headline-sm font-bold text-on-surface">
                        4.9 / 5.0
                      </span>
                    </div>
                  </div>
                  <p className="font-body-lg text-body-lg leading-relaxed text-on-surface">
                    If your routine includes deep intellectual execution, architectural composition,
                    or high-stakes correspondence in an urban center, this combination of active noise
                    suppression and natural acoustic materials represents an enduring quality-of-life
                    investment.
                  </p>
                  <div className="grid grid-cols-1 gap-space-md pt-space-xs sm:grid-cols-2">
                    <div className="space-y-space-xs">
                      <span className="flex items-center gap-1 font-label-sm text-label-sm font-bold text-primary uppercase">
                        <Ms name="check" className="text-[16px]" /> Merits
                      </span>
                      <ul className="space-y-1 text-xs text-on-surface-variant">
                        {data.merits.map((item) => (
                          <li key={item}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-space-xs">
                      <span className="flex items-center gap-1 font-label-sm text-label-sm font-bold text-on-surface-variant uppercase">
                        <Ms name="info" className="text-[16px]" /> Considerations
                      </span>
                      <ul className="space-y-1 text-xs text-on-surface-variant">
                        {data.considerations.map((item) => (
                          <li key={item}>· {item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            </article>

            {/* Right shoppable rail */}
            <aside className="space-y-space-lg lg:col-span-3">
              <div className="sticky top-28 space-y-space-lg">
                <div className="flex items-center gap-space-xs rounded-xl bg-surface-container-lowest p-space-sm shadow-sm">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
                  <div className="flex flex-col">
                    <span className="font-label-sm text-label-sm font-bold text-on-surface">
                      {data.inventory.title}
                    </span>
                    <span className="text-xs text-on-surface-variant">{data.inventory.blurb}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm font-bold tracking-widest text-on-surface-variant uppercase">
                    Artifacts In This Room
                  </span>
                  <span className="font-label-sm text-label-sm font-mono text-primary">03 Items</span>
                </div>

                {data.shoppable.map((item) => (
                  <div
                    key={item.title}
                    className="group relative space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div
                      className={`relative w-full overflow-hidden rounded-xl bg-surface-container-low ${
                        item.aspect === "square" ? "aspect-square" : "aspect-[4/3]"
                      }`}
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        sizes="320px"
                      />
                      <div
                        className={`absolute top-2 left-2 rounded-full px-2 py-0.5 font-label-sm text-[10px] font-bold uppercase ${
                          item.primary
                            ? "bg-on-surface text-surface"
                            : "bg-surface-container-highest text-on-surface"
                        }`}
                      >
                        {item.badge}
                      </div>
                      {item.match ? (
                        <div className="absolute top-2 right-2 flex items-center gap-0.5 rounded-full bg-primary-fixed px-2 py-0.5 font-label-sm text-[10px] font-bold text-on-primary-fixed uppercase">
                          <Ms name="auto_awesome" className="text-[12px]" filled /> {item.match}
                        </div>
                      ) : null}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono text-xs text-on-surface-variant">
                        <span>{item.brand}</span>
                        <span
                          className={
                            item.primary ? "font-semibold text-emerald-700" : undefined
                          }
                        >
                          {item.stock}
                        </span>
                      </div>
                      <h3 className="font-label-lg text-label-lg leading-tight font-bold text-on-surface transition-colors group-hover:text-primary">
                        {item.title}
                      </h3>
                      <p className="text-xs text-on-surface-variant">{item.meta}</p>
                    </div>
                    <div className="flex items-center justify-between pt-space-xs">
                      {item.priceLabel ? (
                        <div className="flex flex-col">
                          <span className="text-xs text-on-surface-variant">{item.priceLabel}</span>
                          <span className="font-price-display text-price-display text-on-surface">
                            {item.price}
                          </span>
                        </div>
                      ) : (
                        <span className="font-price-display text-price-display text-on-surface">
                          {item.price}
                        </span>
                      )}
                      <button
                        type="button"
                        className={
                          item.primary
                            ? "flex items-center gap-1 rounded-full bg-on-surface px-space-md py-2 font-label-sm text-label-sm font-semibold text-surface shadow-sm transition-colors hover:bg-primary"
                            : "rounded-full bg-surface-container px-space-sm py-1.5 font-label-sm text-label-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-high"
                        }
                      >
                        {item.primary ? (
                          <>
                            <Ms name="shopping_bag" className="text-[16px]" />
                            {item.cta}
                          </>
                        ) : (
                          item.cta
                        )}
                      </button>
                    </div>
                  </div>
                ))}

                <div className="relative space-y-space-sm overflow-hidden rounded-2xl bg-gradient-to-br from-primary-fixed/40 via-surface-container to-surface-container-low p-space-md shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-primary">
                      <Ms name="auto_awesome" className="text-[18px]" />
                      <span className="font-label-sm text-label-sm font-bold tracking-wider uppercase">
                        Atelier Synergy Bundle
                      </span>
                    </div>
                    <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label-sm text-[10px] font-bold text-on-primary">
                      {data.bundle.save}
                    </span>
                  </div>
                  <h4 className="font-headline-sm text-headline-sm text-on-surface">
                    {data.bundle.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-on-surface-variant">{data.bundle.blurb}</p>
                  <div className="flex items-baseline gap-2 pt-space-xs">
                    <span className="font-price-display text-price-display font-bold text-primary">
                      {data.bundle.price}
                    </span>
                    <span className="text-xs text-on-surface-variant line-through">
                      {data.bundle.compare}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 font-label-sm text-label-sm font-bold text-on-primary shadow-sm transition-all hover:bg-primary-container"
                  >
                    <Ms name="add_shopping_cart" className="text-[16px]" />
                    Add Suite to Bag (1-Tap)
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Product shelf */}
        <section className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-space-lg">
            <div className="flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
              <div>
                <div className="flex items-center gap-space-xs font-mono text-xs font-bold tracking-wider text-primary uppercase">
                  <Ms name="shelves" className="text-[18px]" />
                  <span>Atelier Lookbook Catalog</span>
                </div>
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  Curated Artifacts in This Study
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1 font-label-md text-label-md font-bold text-primary hover:underline"
              >
                <span>View All 18 Workspace Curations</span>
                <Ms name="arrow_forward" className="text-[16px]" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
              {data.shelf.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="space-y-space-sm">
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-surface-container-low">
                      <Image
                        src={item.imageUrl}
                        alt={item.imageAlt}
                        fill
                        className="object-cover"
                        sizes="(max-width:640px) 100vw, 25vw"
                      />
                      <span className="absolute bottom-2 left-2 rounded bg-surface/90 px-2 py-0.5 font-mono text-[10px] font-bold text-on-surface uppercase backdrop-blur-sm">
                        {item.chip}
                      </span>
                    </div>
                    <div>
                      <span className="font-mono text-xs text-on-surface-variant uppercase">
                        {item.category}
                      </span>
                      <h3 className="font-label-lg text-label-lg font-bold text-on-surface">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-on-surface-variant">{item.blurb}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-space-md">
                    <span className="font-price-display text-price-display text-on-surface">
                      {item.price}
                    </span>
                    <button
                      type="button"
                      className="rounded-full bg-surface-container p-2 text-on-surface transition-colors hover:bg-primary hover:text-on-primary"
                    >
                      <Ms name="add_shopping_cart" className="text-[18px]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Author + charter */}
        <section className="w-full px-margin-sm py-space-xl lg:px-margin">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-space-lg lg:grid-cols-12 lg:gap-gutter">
            <div className="flex flex-col items-start gap-space-lg space-y-space-md rounded-2xl bg-surface-container p-space-lg sm:flex-row lg:col-span-7">
              <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-2xl bg-surface-container-highest sm:h-32 sm:w-32">
                <Image
                  src={data.author.bioImageUrl}
                  alt={data.author.bioImageAlt}
                  fill
                  className="object-cover"
                  sizes="128px"
                />
              </div>
              <div className="space-y-space-xs">
                <div className="flex items-center gap-space-xs">
                  <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
                    {data.author.name}
                  </span>
                  <span className="rounded bg-primary-fixed px-2 py-0.5 font-label-sm text-[10px] font-bold text-on-primary-fixed uppercase">
                    Senior Curator
                  </span>
                </div>
                <p className="font-label-sm text-label-sm font-mono text-primary">
                  {data.author.credentials}
                </p>
                <p className="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                  {data.author.bio}
                </p>
                <div className="flex items-center gap-space-md pt-space-xs font-label-sm text-label-sm font-semibold text-on-surface">
                  {data.author.links.map((link, i) => (
                    <span key={link} className="contents">
                      {i > 0 ? <span>·</span> : null}
                      <a href="#" className="transition-colors hover:text-primary">
                        {link}
                      </a>
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-between space-y-space-sm rounded-2xl bg-surface-container-low p-space-lg lg:col-span-5">
              <div>
                <div className="flex items-center gap-2 pb-1 text-primary">
                  <Ms name="science" className="text-[20px]" />
                  <span className="font-label-sm text-label-sm font-bold tracking-wider uppercase">
                    Independent Testing Charter
                  </span>
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">
                  Zero Sponsored Placements
                </h3>
                <p className="pt-space-xs font-body-md text-body-md text-xs leading-relaxed text-on-surface-variant">
                  ShopMind Journal maintains absolute editorial independence. We do not accept paid
                  manufacturer placement, free promotional review units, or sponsored editorial
                  mandates. All hardware evaluated is purchased through authorized retail allocation
                  and verified inside our Gulshan-2 Soundstage chamber.
                </p>
              </div>
              <div className="flex items-center justify-between pt-space-sm font-mono text-[11px] text-on-surface-variant">
                <span>Audit ID: SM-AC-2026-088</span>
                <span>Verified 14-Feb-2026</span>
              </div>
            </div>
          </div>
        </section>

        {/* Related stories */}
        <section className="w-full px-margin-sm pb-space-xl lg:px-margin">
          <div className="mx-auto max-w-[1440px] space-y-space-lg">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-on-surface-variant uppercase">
                  Selected Monograph Series
                </span>
                <h2 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
                  Continue Exploring
                </h2>
              </div>
              <Link
                href="/journal"
                className="hidden font-label-md text-label-md font-bold text-primary hover:underline sm:inline-block"
              >
                The Complete Journal Archive →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-gutter md:grid-cols-3">
              {data.related.map((story) => (
                <article
                  key={story.title}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm transition-all hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-container">
                    <Image
                      src={story.imageUrl}
                      alt={story.imageAlt}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width:768px) 100vw, 33vw"
                    />
                    <span className="absolute top-3 left-3 rounded bg-surface/90 px-2.5 py-1 font-mono text-xs font-bold uppercase backdrop-blur-sm">
                      {story.tag}
                    </span>
                  </div>
                  <div className="flex flex-grow flex-col justify-between space-y-space-sm p-space-md">
                    <div className="space-y-1">
                      <span className="font-label-sm text-label-sm text-on-surface-variant">
                        {story.meta}
                      </span>
                      <h3 className="font-headline-sm text-headline-sm leading-snug text-on-surface transition-colors group-hover:text-primary">
                        {story.title}
                      </h3>
                      <p className="line-clamp-2 font-body-md text-body-md text-xs text-on-surface-variant">
                        {story.blurb}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 font-label-sm text-label-sm font-bold text-primary">
                      <span>Read Essay</span>
                      <Ms name="arrow_forward" className="text-[16px]" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Newsletter */}
        <section className="w-full px-margin-sm pb-space-xl lg:px-margin">
          <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-3xl bg-inverse-surface p-space-lg text-inverse-on-surface lg:p-space-xl">
            <div className="pointer-events-none absolute -top-20 -right-20 h-96 w-96 rounded-full bg-primary-container/20 blur-3xl" />
            <div className="relative z-10 grid grid-cols-1 items-center gap-space-lg lg:grid-cols-12">
              <div className="space-y-space-sm lg:col-span-7">
                <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-widest text-primary-fixed uppercase">
                  <Ms name="mail" className="text-[18px]" />
                  <span>ShopMind Gazette · Weekly Archival Dispatch</span>
                </div>
                <h2 className="font-headline-2xl text-headline-2xl leading-none tracking-tight text-inverse-on-surface">
                  Architectural Curations, Delivered Friday Mornings.
                </h2>
                <p className="max-w-xl font-body-lg text-body-lg text-tertiary-fixed-dim">
                  A strictly curated digest exploring acoustic design, artisanal living objects, and
                  quiet computational tools for tastemakers in Bangladesh and the diaspora.
                </p>
              </div>
              <div className="space-y-space-sm lg:col-span-5">
                <form
                  className="flex flex-col gap-2 sm:flex-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setNewsletterOk(true);
                  }}
                >
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Enter your private email address..."
                    className="w-full rounded-full border-0 bg-surface-container-highest/20 px-space-md py-3.5 text-sm text-inverse-on-surface placeholder:text-tertiary-fixed-dim/60 focus:ring-2 focus:ring-primary-fixed focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="whitespace-nowrap rounded-full bg-primary-container px-space-lg py-3.5 font-label-md text-label-md font-bold text-on-primary shadow-md transition-colors hover:bg-primary-fixed hover:text-on-primary-fixed"
                  >
                    Subscribe
                  </button>
                </form>
                {newsletterOk ? (
                  <div className="font-mono text-xs text-primary-fixed">
                    ✓ Registration acknowledged. Your welcome monograph is dispatching.
                  </div>
                ) : null}
                <p className="font-label-sm text-[11px] text-tertiary-fixed-dim">
                  Strict editorial privacy. No third-party data tracking. Unsubscribe in one tap.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Trust pillars */}
        <section className="w-full bg-surface-container px-margin-sm py-space-lg lg:px-margin">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-space-md lg:grid-cols-4">
            {data.trust.map((item) => (
              <div key={item.title} className="flex items-center gap-space-sm">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-sm">
                  <Ms name={item.icon} className="text-[20px]" />
                </span>
                <div className="flex flex-col">
                  <span className="font-label-md text-label-md font-bold text-on-surface">
                    {item.title}
                  </span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    {item.blurb}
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
