"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { floatingConciergeDesignFixture as data } from "@/data/fixtures/floating-concierge-design";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />
  );
}

function categoryTone(tone: "primary" | "secondary" | "muted") {
  if (tone === "secondary") return "text-secondary";
  if (tone === "muted") return "text-on-surface-variant";
  return "text-primary";
}

export function FloatingConciergeDesignView() {
  const [open, setOpen] = useState(true);
  const [minimized, setMinimized] = useState(false);
  const [composer, setComposer] = useState<string>("");

  const drawerVisible = open && !minimized;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!composer.trim()) return;
    setComposer("");
  };

  const fillPrompt = (prompt: string) => setComposer(prompt);

  return (
    <main className="relative min-h-screen w-full bg-surface">
      <div className="relative flex w-full flex-col">
        {/* Blurred merchandising backdrop */}
        <div
          className={`pointer-events-none flex w-full select-none flex-col opacity-75 transition-all duration-300 ${
            drawerVisible ? "blur-[2px]" : "blur-0 opacity-100"
          }`}
        >
          <div className="flex w-full items-center justify-between px-margin-sm pt-space-md pb-space-lg lg:px-margin">
            <div className="flex items-center gap-space-md">
              <span className="rounded-full bg-surface-container-high px-space-md py-1 font-label-sm tracking-widest text-on-surface-variant uppercase">
                {data.backdrop.badge}
              </span>
              <span className="font-label-md text-on-surface-variant">
                {data.backdrop.curatedFor} <strong>{data.backdrop.patron}</strong> ·{" "}
                {data.backdrop.locale}
              </span>
            </div>
            <div className="hidden items-center gap-space-lg sm:flex">
              <span className="flex items-center gap-space-xs font-label-sm tracking-widest text-secondary uppercase">
                <span className="h-2 w-2 rounded-full bg-secondary-container" />{" "}
                {data.backdrop.courier}
              </span>
              <span className="font-label-sm text-on-surface-variant">{data.backdrop.reserve}</span>
            </div>
          </div>

          <div className="w-full px-margin-sm pb-space-xl lg:px-margin">
            <div className="relative w-full overflow-hidden rounded-xl bg-surface-container-lowest shadow-md">
              <div className="grid min-h-[320px] grid-cols-1 lg:min-h-[460px] lg:grid-cols-12">
                <div className="z-10 flex flex-col justify-between p-space-lg lg:col-span-7 lg:p-space-xl">
                  <div className="flex flex-col gap-space-xs">
                    <div className="flex items-center gap-space-xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary-container" />
                      <span className="font-label-sm tracking-widest text-primary uppercase">
                        {data.backdrop.heroEyebrow}
                      </span>
                    </div>
                    <h1 className="mt-space-sm font-headline-2xl text-headline-2xl leading-none text-on-surface">
                      {data.backdrop.heroTitle}
                      <br />
                      <span className="font-headline-2xl text-primary italic">
                        {data.backdrop.heroTitleAccent}
                      </span>
                    </h1>
                    <p className="mt-space-sm max-w-md font-body-lg text-body-lg text-on-surface-variant">
                      {data.backdrop.heroBody}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-space-md pt-space-lg">
                    <div className="flex items-center gap-space-sm rounded-full bg-inverse-surface px-space-lg py-2.5 font-label-md text-inverse-on-surface">
                      <span>{data.backdrop.heroCtaPrimary}</span>
                      <Ms name="arrow_forward" className="text-[18px]" />
                    </div>
                    <div className="rounded-full bg-surface-container px-space-lg py-2.5 font-label-md text-on-surface">
                      {data.backdrop.heroCtaSecondary}
                    </div>
                  </div>
                </div>
                <div className="relative flex items-center justify-center overflow-hidden bg-surface-container-low p-space-lg lg:col-span-5">
                  <div className="relative h-56 w-full overflow-hidden rounded-lg shadow-sm lg:h-full lg:min-h-[360px]">
                    <Image
                      src={data.backdrop.heroImageUrl}
                      alt={data.backdrop.heroImageAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      priority
                    />
                  </div>
                  <div className="absolute bottom-space-md left-space-md flex items-center gap-space-xs rounded-full bg-surface/90 px-space-md py-1.5 shadow-sm backdrop-blur-md">
                    <Ms name="verified" className="text-[16px] text-secondary" />
                    <span className="font-label-sm font-medium text-on-surface">
                      {data.backdrop.heroStock}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="w-full px-margin-sm pb-space-xl lg:px-margin">
            <div className="flex items-center justify-between pb-space-md">
              <div>
                <span className="font-label-sm tracking-widest text-on-surface-variant uppercase">
                  {data.backdrop.gridEyebrow}
                </span>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  {data.backdrop.gridTitle}
                </h2>
              </div>
              <div className="flex items-center gap-space-sm font-label-md text-on-surface-variant">
                <span>{data.backdrop.viewAll}</span>
                <Ms name="chevron_right" className="text-[18px]" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-space-lg sm:grid-cols-2 lg:grid-cols-4">
              {data.backdrop.products.map((product) => (
                <div
                  key={product.name}
                  className="flex flex-col gap-space-sm rounded-xl bg-surface-container-lowest p-space-md shadow-sm"
                >
                  <div className="relative h-48 w-full overflow-hidden rounded-lg bg-surface-container">
                    <Image
                      src={product.imageUrl}
                      alt={product.imageAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 100vw, 25vw"
                    />
                  </div>
                  <span
                    className={`font-label-sm tracking-wide uppercase ${categoryTone(product.categoryTone)}`}
                  >
                    {product.category}
                  </span>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{product.name}</h3>
                  <span className="font-price-display text-price-display text-on-surface">
                    {product.price}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Dim overlay while drawer open */}
        {drawerVisible ? (
          <button
            type="button"
            aria-label="Close concierge backdrop"
            className="pointer-events-auto fixed inset-0 z-40 bg-inverse-surface/20 backdrop-blur-[2px] transition-opacity"
            onClick={() => setOpen(false)}
          />
        ) : null}

        {/* Floating drawer */}
        {drawerVisible ? (
          <aside
            className="fixed right-4 bottom-6 z-50 flex h-[min(720px,calc(100vh-5rem))] w-[min(440px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-2xl sm:right-8"
            style={{
              boxShadow:
                "0 24px 60px -12px rgba(26, 28, 26, 0.25), 0 0 0 1px rgba(86, 52, 217, 0.12)",
            }}
            role="dialog"
            aria-label="ShopMind AI Concierge"
          >
            <div className="flex select-none items-center justify-between bg-surface-container-low px-space-md py-space-sm">
              <div className="flex items-center gap-space-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container shadow-md">
                  <Ms name="auto_awesome" className="text-[18px] text-on-primary" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-space-xs">
                    <span className="font-headline-sm text-headline-sm leading-tight text-on-surface">
                      {data.drawer.title}
                    </span>
                    <span className="rounded-full bg-primary-fixed px-1.5 py-0.2 font-label-sm tracking-tighter text-on-primary-fixed uppercase">
                      {data.drawer.badge}
                    </span>
                  </div>
                  <span className="truncate font-label-sm text-label-sm text-on-surface-variant">
                    {data.drawer.subtitle}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-space-xs">
                <button
                  type="button"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-variant"
                  title="Minimize Drawer"
                  onClick={() => setMinimized(true)}
                >
                  <Ms name="remove" className="text-[18px]" />
                </button>
                <Link
                  href={data.drawer.studioHref}
                  className="flex items-center gap-0.5 rounded-full bg-primary-fixed px-space-sm py-1 font-label-sm text-label-sm text-on-primary-fixed transition-colors hover:bg-primary-fixed-dim"
                  title="Open Full Screen Studio"
                >
                  <span>{data.drawer.studioLabel}</span>
                  <Ms name="north_east" className="text-[14px]" />
                </Link>
                <button
                  type="button"
                  className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-variant"
                  title="Close Concierge"
                  onClick={() => setOpen(false)}
                >
                  <Ms name="close" className="text-[18px]" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between bg-surface-container px-space-md py-1.5">
              <div className="flex items-center gap-space-xs truncate">
                <Ms name="sensors" className="text-[15px] text-primary" />
                <span className="truncate font-label-sm text-label-sm text-on-surface">
                  {data.drawer.contextBrowsing}{" "}
                  <strong>{data.drawer.contextCategory}</strong>
                </span>
              </div>
              <span className="whitespace-nowrap pl-space-xs font-label-sm text-label-sm text-on-surface-variant">
                {data.drawer.contextLocale}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-space-md overflow-y-auto bg-surface/50 p-space-md">
              {/* Greeting */}
              <div className="flex items-start gap-space-sm">
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container">
                  <Ms name="auto_awesome" className="text-[14px] text-on-primary" />
                </div>
                <div className="flex max-w-[88%] flex-col gap-space-xs">
                  <div className="rounded-xl rounded-tl-sm bg-surface-container-low p-space-md text-on-surface shadow-sm">
                    <p className="font-body-md text-body-md leading-relaxed">
                      Good afternoon,{" "}
                      <span className="font-semibold">{data.drawer.greetingName}</span>. How may I
                      assist your curation today? I can evaluate acoustic performance, compare
                      atelier craftsmanship, or check real-time stock across Greater Dhaka.
                    </p>
                  </div>
                  <span className="px-1 font-label-sm text-on-surface-variant">
                    {data.drawer.greetingTime}
                  </span>
                </div>
              </div>

              {/* Prompts */}
              <div className="flex flex-col gap-1.5 pl-8">
                <span className="font-label-sm text-[10px] tracking-wider text-on-surface-variant uppercase">
                  {data.drawer.promptsLabel}
                </span>
                <div className="flex flex-col gap-1.5">
                  {data.drawer.prompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="group flex items-center justify-between rounded-lg bg-surface-container-lowest px-space-md py-1.5 text-left font-label-md text-label-md text-primary shadow-sm transition-all hover:bg-primary-fixed/30"
                      onClick={() => fillPrompt(prompt)}
                    >
                      <span className="truncate">{prompt}</span>
                      <Ms
                        name="arrow_forward"
                        className="ml-1 shrink-0 text-[14px] text-outline group-hover:text-primary"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* User bubble */}
              <div className="flex items-start justify-end gap-space-sm">
                <div className="flex max-w-[85%] flex-col items-end gap-space-xs">
                  <div className="rounded-xl rounded-tr-sm bg-inverse-surface p-space-md text-inverse-on-surface shadow-sm">
                    <p className="font-body-md text-body-md leading-relaxed">
                      {data.drawer.userMessage}
                    </p>
                  </div>
                  <span className="px-1 font-label-sm text-on-surface-variant">
                    {data.drawer.userTime}
                  </span>
                </div>
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary">
                  <Ms name="person" className="text-[13px] text-on-primary" />
                </div>
              </div>

              {/* AI reply + product */}
              <div className="flex items-start gap-space-sm">
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container">
                  <Ms name="auto_awesome" className="text-[14px] text-on-primary" />
                </div>
                <div className="flex max-w-[90%] flex-col gap-space-sm">
                  <div className="flex flex-col gap-space-sm rounded-xl rounded-tl-sm bg-surface-container-low p-space-md text-on-surface shadow-sm">
                    <p className="font-body-md text-body-md leading-relaxed">{data.drawer.reply}</p>
                    <div className="flex flex-col gap-space-xs rounded-lg bg-surface-container-lowest p-space-xs shadow-sm">
                      <div className="flex gap-space-sm p-space-xs">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-surface-container">
                          <Image
                            src={data.drawer.product.imageUrl}
                            alt={data.drawer.product.imageAlt}
                            fill
                            className="object-cover"
                            sizes="80px"
                          />
                          <span className="absolute top-1 left-1 rounded bg-inverse-surface/80 px-1 py-0.5 font-label-sm text-[9px] tracking-wider text-inverse-on-surface uppercase">
                            {data.drawer.product.badge}
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div>
                            <span className="font-label-sm text-[10px] font-bold tracking-wider text-primary uppercase">
                              {data.drawer.product.archive}
                            </span>
                            <h4 className="truncate font-headline-sm text-base leading-snug text-headline-sm text-on-surface">
                              {data.drawer.product.name}
                            </h4>
                            <div className="mt-0.5 flex items-baseline gap-space-xs">
                              <span className="font-price-display text-base text-price-display text-on-surface">
                                {data.drawer.product.price}
                              </span>
                              <span className="font-label-sm text-[11px] text-on-surface-variant line-through">
                                {data.drawer.product.comparePrice}
                              </span>
                              <span className="rounded bg-secondary-container/20 px-1.5 py-0.2 font-label-sm text-[10px] font-semibold text-secondary">
                                {data.drawer.product.save}
                              </span>
                            </div>
                          </div>
                          <div className="mt-1 flex items-center gap-space-xs">
                            <span className="h-1.5 w-1.5 rounded-full bg-secondary-container" />
                            <span className="truncate font-label-sm text-[11px] font-medium text-secondary">
                              {data.drawer.product.stock}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-space-xs border-t-0 pt-1">
                        <button
                          type="button"
                          className="flex items-center justify-center gap-1 rounded-md bg-inverse-surface px-space-sm py-2 font-label-sm text-label-sm text-inverse-on-surface shadow-sm transition-colors hover:bg-surface-variant hover:text-on-surface"
                        >
                          <Ms name="shopping_bag" className="text-[14px]" />
                          <span>{data.drawer.product.bagCta}</span>
                        </button>
                        <button
                          type="button"
                          className="flex items-center justify-center gap-1 rounded-md bg-surface-container px-space-sm py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-high"
                        >
                          <Ms name="compare_arrows" className="text-[14px]" />
                          <span>{data.drawer.product.compareCta}</span>
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        className="flex items-center gap-1 font-label-sm text-label-sm text-primary transition-colors hover:text-primary-container"
                      >
                        <Ms name="balance" className="text-[14px]" />
                        <span>{data.drawer.product.comparePeer}</span>
                      </button>
                      <span className="font-label-sm text-[10px] text-on-surface-variant">
                        {data.drawer.product.vault}
                      </span>
                    </div>
                  </div>
                  <span className="px-1 font-label-sm text-on-surface-variant">
                    {data.drawer.replyMeta}
                  </span>
                </div>
              </div>
            </div>

            <form
              onSubmit={onSubmit}
              className="flex flex-col gap-space-xs bg-surface-container-lowest p-space-md shadow-[0_-4px_20px_rgba(0,0,0,0.03)]"
            >
              <div className="flex items-center gap-space-xs rounded-xl bg-surface-container-low px-space-sm py-1.5 transition-all focus-within:ring-2 focus-within:ring-primary/20">
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                  title="Visual Image Search"
                >
                  <Ms name="photo_camera" className="text-[18px]" />
                </button>
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                  title="Voice Search"
                >
                  <Ms name="mic" className="text-[18px]" />
                </button>
                <input
                  className="flex-1 border-0 bg-transparent px-space-xs font-body-md text-body-md text-on-surface outline-none placeholder:text-outline-variant"
                  placeholder={data.drawer.composerPlaceholder}
                  type="text"
                  value={composer}
                  onChange={(e) => setComposer(e.target.value)}
                />
                <button
                  type="submit"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary shadow-sm transition-opacity hover:opacity-90"
                >
                  <Ms name="arrow_upward" className="text-[16px]" />
                </button>
              </div>
              <div className="flex items-center justify-between px-space-xs pt-1 font-label-sm text-[11px] text-on-surface-variant">
                <span className="flex items-center gap-1">
                  <Ms name="lock" className="text-[13px] text-primary" />
                  <span>{data.drawer.trust}</span>
                </span>
                <span className="font-medium text-secondary">{data.drawer.protocol}</span>
              </div>
            </form>
          </aside>
        ) : null}

        {/* Reopen FAB */}
        <button
          type="button"
          id="reopen-assistant-btn"
          className={`${
            drawerVisible ? "hidden" : "inline-flex"
          } fixed right-4 bottom-6 z-30 h-14 w-14 items-center justify-center rounded-full bg-primary-container text-on-primary shadow-xl transition-transform hover:scale-105 sm:right-8`}
          aria-label="Open ShopMind AI Concierge"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
        >
          <Ms name="auto_awesome" className="text-[24px]" />
        </button>
      </div>
    </main>
  );
}
