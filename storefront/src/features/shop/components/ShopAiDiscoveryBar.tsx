"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Search, Sparkles } from "@/components/icons";

export function ShopAiDiscoveryBar({
  prompts,
}: {
  prompts: { label: string; href: string }[];
}) {
  const router = useRouter();
  const [value, setValue] = useState("");

  function inquire(raw?: string) {
    const q = (raw ?? value).trim();
    if (!q) {
      router.push("/ai");
      return;
    }
    const match = prompts.find((p) => p.label === q);
    router.push(match?.href ?? `/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <section className="w-full py-4 md:py-5" aria-labelledby="shop-ai-heading">
      <div className="container-shop">
        <div className="relative overflow-hidden rounded-2xl bg-primary-fixed/30 p-5 shadow-[var(--shadow-soft)] md:p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-[var(--shadow-soft)]">
                <Sparkles className="h-4 w-4" strokeWidth={1.6} aria-hidden />
              </span>
              <div>
                <h2
                  id="shop-ai-heading"
                  className="text-[length:var(--text-headline-sm)] font-semibold text-charcoal"
                >
                  Looking for something specific? Ask ShopMind Concierge.
                </h2>
                <p className="mt-0.5 text-[length:var(--text-body-md)] text-muted">
                  Optional AI search — classic filters and browse remain the source of truth.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-white px-3 py-1.5 text-[length:var(--text-label-sm)] text-muted shadow-[var(--shadow-soft)] md:self-auto">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Bengali &amp; English context aware
            </span>
          </div>

          <div className="relative mb-3 flex items-center">
            <Sparkles
              className="pointer-events-none absolute left-4 h-5 w-5 text-primary"
              strokeWidth={1.6}
              aria-hidden
            />
            <input
              type="search"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") inquire();
              }}
              placeholder="e.g. breathable silk under ৳20,000 or wireless audio with wood accents…"
              className="w-full rounded-full bg-white py-3.5 pr-32 pl-12 text-[length:var(--text-body-md)] text-charcoal shadow-[var(--shadow-soft)] placeholder:text-outline/70 focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="Ask ShopMind Concierge"
            />
            <div className="absolute right-2 flex items-center gap-1">
              <button
                type="button"
                className="rounded-full p-2 text-muted transition hover:text-primary"
                title="Visual search opens AI studio"
                onClick={() => router.push("/ai")}
              >
                <Camera className="h-5 w-5" strokeWidth={1.6} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => inquire()}
                className="rounded-full bg-primary px-5 py-2 text-[length:var(--text-label-md)] font-semibold text-white shadow-[var(--shadow-soft)] transition hover:brightness-110"
              >
                Inquire
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[length:var(--text-label-sm)] uppercase tracking-wider text-muted">
              Try asking:
            </span>
            {prompts.map((prompt) => (
              <button
                key={prompt.label}
                type="button"
                onClick={() => inquire(prompt.label)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[length:var(--text-label-sm)] text-charcoal shadow-[var(--shadow-soft)] transition hover:bg-surface-low"
              >
                <Search className="h-3.5 w-3.5 text-primary" strokeWidth={1.6} aria-hidden />
                {prompt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
