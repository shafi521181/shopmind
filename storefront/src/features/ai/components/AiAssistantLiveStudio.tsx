"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { useBrowsingLabel } from "@/features/ai/concierge/AiBrowsingContext";
import { AiChatComposer } from "@/features/ai/concierge/AiChatComposer";
import { AiConversation } from "@/features/ai/concierge/AiConversation";
import { AiErrorState } from "@/features/ai/concierge/AiErrorState";
import { AiProductCard } from "@/features/ai/concierge/AiProductCard";
import { AiRateLimitNotice } from "@/features/ai/concierge/AiRateLimitNotice";
import { AiSuggestedPrompts } from "@/features/ai/concierge/AiSuggestedPrompts";
import { AiWelcomeMessage } from "@/features/ai/concierge/AiWelcomeMessage";
import { catalogImageUrl, formatMinor, stockLabel } from "@/features/ai/concierge/format";
import { SUPPORTED_PROMPTS } from "@/features/ai/concierge/prompts";
import { useConciergeChat } from "@/features/ai/concierge/useConciergeChat";

function Ms({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`} aria-hidden data-ms={name} />;
}

export function AiAssistantLiveStudio() {
  const chat = useConciergeChat();
  const cart = useLiveCart();
  const browsing = useBrowsingLabel();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const hasUser = chat.messages.some((message) => message.role === "user");
  const prompts = hasUser ? chat.followUpPrompts : [...SUPPORTED_PROMPTS];
  const rateLimited = Boolean(chat.rateLimitedUntil && chat.rateLimitedUntil > now);

  const latestAssistant = useMemo(() => {
    for (let i = chat.messages.length - 1; i >= 0; i -= 1) {
      const message = chat.messages[i];
      if (message?.role === "assistant") return message;
    }
    return null;
  }, [chat.messages]);

  const latestProducts = useMemo(() => {
    if (latestAssistant?.products.length) return latestAssistant.products;
    for (let i = chat.messages.length - 1; i >= 0; i -= 1) {
      const message = chat.messages[i];
      if (message?.role === "assistant" && message.products.length > 0) return message.products;
    }
    return [];
  }, [chat.messages, latestAssistant]);

  const showEmptyCatalog = Boolean(
    !chat.sending && latestAssistant && latestAssistant.products.length === 0,
  );

  const focused = latestProducts[0] ?? null;
  const focusedImage = focused ? catalogImageUrl(focused.imageUrl) : null;

  useEffect(() => {
    composerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!chat.rateLimitedUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [chat.rateLimitedUntil]);

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || chat.sending || rateLimited) return;
    setDraft(value);
    void chat.send(value).then((ok) => {
      if (ok) setDraft("");
    });
  };

  const onAdd = (variantId: number) => cart.addItem(variantId, 1).then(() => undefined);

  return (
    <main
      className="min-h-[calc(100vh-20rem)] w-full bg-surface"
      data-ai-studio="live"
      aria-labelledby="ai-studio-title"
    >
      <div className="mx-auto w-full max-w-[1536px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* ZONE 1 — session chrome */}
          <aside className="flex flex-col gap-5 rounded-2xl bg-surface-container-lowest/80 p-4 shadow-sm backdrop-blur-md lg:col-span-3 xl:col-span-2">
            <h1 id="ai-studio-title" className="sr-only">
              AI Shopping Assistant
            </h1>
            <button
              type="button"
              disabled={chat.sending}
              onClick={() => {
                chat.reset();
                setDraft("");
                composerRef.current?.focus();
              }}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-on-surface px-4 py-3 text-surface-container-lowest shadow-sm transition-all hover:bg-tertiary disabled:opacity-50"
            >
              <Ms
                name="add_circle"
                className="text-[18px] text-primary-fixed transition-transform group-hover:rotate-45"
              />
              <span className="font-label-lg text-label-lg tracking-wide">New conversation</span>
            </button>

            <div className="flex flex-col gap-1.5">
              <span className="px-2 font-label-sm text-label-sm tracking-widest text-on-surface-variant/80 uppercase">
                Current session
              </span>
              <div className="flex flex-col gap-1 rounded-xl bg-primary-fixed/25 p-2.5 text-on-surface shadow-sm">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-label-md text-label-md font-semibold text-primary">
                    Catalog shopping
                  </span>
                  <span className="rounded-full bg-primary px-1.5 py-0.5 font-label-sm text-[10px] text-on-primary">
                    Live
                  </span>
                </div>
                <p className="line-clamp-2 font-body-md text-[12px] text-on-surface-variant">
                  {hasUser
                    ? `${chat.messages.filter((m) => m.role === "user").length} message(s) · published catalog only`
                    : "Ask about published products, prices, or stock."}
                </p>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-3 rounded-xl bg-surface-container-low/70 p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Ms name="psychology" className="text-[16px] text-primary" />
                  <span className="font-label-sm text-label-sm text-on-surface">Assistant mode</span>
                </div>
                <span className="rounded-full bg-primary-fixed px-2 py-0.5 font-label-sm text-[10px] text-primary">
                  {chat.provider?.liveModelCalled ? "Live model" : "Catalog sandbox"}
                </span>
              </div>
              <p className="font-label-sm text-[11px] text-on-surface-variant">
                Recommendations use published products only. Live OpenAI stays blocked unless authorized.
              </p>
              <Link
                href="/help"
                className="group mt-1 flex items-center justify-center gap-2 rounded-lg bg-surface-container-highest px-3 py-2 font-label-md text-[12px] text-on-surface transition-colors hover:bg-surface-container"
              >
                <Ms name="support_agent" className="text-[16px] text-secondary" />
                <span>Human support</span>
              </Link>
            </div>
          </aside>

          {/* ZONE 2 — conversation */}
          <section className="flex min-h-[70vh] flex-col gap-4 lg:col-span-6 xl:col-span-7">
            <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container-lowest px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                <span className="font-label-sm text-label-sm tracking-wide text-on-surface">
                  ShopMind AI
                </span>
                <span className="font-label-sm text-outline-variant">·</span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">
                  Catalog assistant
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                Browsing: <strong className="text-on-surface">{browsing}</strong>
              </span>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-2xl bg-surface/40 p-4">
              <AiWelcomeMessage customerName={chat.customerName} />
              <AiSuggestedPrompts
                prompts={prompts}
                disabled={chat.sending || rateLimited}
                onSelect={submit}
              />
              <AiConversation
                messages={chat.messages}
                pending={chat.sending}
                onAdd={onAdd}
                onCompare={(ids) => void chat.compare(ids)}
              />
              {showEmptyCatalog ? (
                <p
                  role="status"
                  className="rounded-xl bg-surface-container-low px-4 py-3 font-body-md text-body-md text-on-surface-variant"
                >
                  No matching published products for that request. Try a different category, budget, or size.
                </p>
              ) : null}
              <AiErrorState message={chat.error} onDismiss={chat.dismissError} />
            </div>

            <div className="sticky bottom-4 z-20">
              <AiRateLimitNotice until={rateLimited ? chat.rateLimitedUntil : null} />
              <div className="overflow-hidden rounded-2xl bg-surface-container-lowest/95 shadow-xl backdrop-blur-xl">
                <AiChatComposer
                  ref={composerRef}
                  draft={draft}
                  sending={chat.sending}
                  rateLimited={rateLimited}
                  provider={chat.provider}
                  onDraft={setDraft}
                  onSubmit={() => submit(draft)}
                />
              </div>
            </div>
          </section>

          {/* ZONE 3 — live product inspector */}
          <aside className="flex flex-col gap-5 rounded-2xl bg-surface-container-lowest p-5 shadow-sm lg:col-span-3">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-sm text-label-sm font-bold tracking-widest text-primary uppercase">
                  Live pick
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">Product focus</h2>
              </div>
              <span
                className="h-2.5 w-2.5 animate-pulse rounded-full bg-secondary-container"
                title="Catalog-backed"
              />
            </div>

            {focused ? (
              <>
                <div className="relative flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl bg-surface-container-low">
                  {focusedImage ? (
                    // Catalog files are served by the API origin.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={focusedImage}
                      alt={focused.imageAlt || focused.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-label-sm text-on-surface-variant">No image</span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline-md text-headline-md text-on-surface">{focused.title}</h3>
                  <p className="font-price-display text-price-display text-on-surface">
                    {formatMinor(focused.priceAmountMinor, focused.currency) ?? "Price unavailable"}
                  </p>
                  <p className="font-label-sm text-label-sm text-secondary">
                    {stockLabel(focused.availability)}
                  </p>
                  {focused.slug ? (
                    <Link
                      href={`/products/${focused.slug}`}
                      className="mt-2 inline-flex items-center gap-1 font-label-md text-label-md text-primary underline-offset-2 hover:underline"
                    >
                      View product details
                      <Ms name="arrow_forward" className="text-[16px]" />
                    </Link>
                  ) : null}
                </div>
                <AiProductCard product={focused} pending={chat.sending || cart.pending} onAdd={onAdd} />
              </>
            ) : (
              <p className="rounded-xl bg-surface-container-low p-4 font-body-md text-body-md text-on-surface-variant">
                Product cards appear here after the assistant returns published catalog matches.
              </p>
            )}

            {latestProducts.length > 1 ? (
              <div className="flex flex-col gap-3">
                <span className="font-label-sm text-label-sm tracking-widest text-on-surface-variant uppercase">
                  More matches
                </span>
                {latestProducts.slice(1, 4).map((product) => (
                  <AiProductCard
                    key={product.id}
                    product={product}
                    pending={chat.sending || cart.pending}
                    onAdd={onAdd}
                  />
                ))}
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </main>
  );
}
