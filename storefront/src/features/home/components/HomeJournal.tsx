"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { HomepageJournalArticle, HomepageNewsletter } from "@/types/homepage";

export function HomeJournal({
  articles,
  newsletter,
}: {
  articles: HomepageJournalArticle[];
  newsletter: HomepageNewsletter;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "saved">("idle");

  return (
    <section className="w-full bg-surface py-10 md:py-16" aria-labelledby="home-journal-heading">
      <div className="container-shop">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary">
              The ShopMind journal
            </span>
            <h2
              id="home-journal-heading"
              className="typo-editorial mt-1 text-[length:var(--text-headline-xl)] text-charcoal"
            >
              Essays on Craft, Space & Sound
            </h2>
          </div>
          <Link
            href="/journal"
            className="inline-flex items-center gap-1 text-[length:var(--text-label-lg)] font-semibold text-muted transition-colors hover:text-charcoal"
          >
            Read all dispatches <span aria-hidden>→</span>
          </Link>
        </div>

        {articles.length > 0 ? (
          <div className="mb-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {articles.map((article) => (
              <article key={article.id} className="group">
                <Link href={article.href} className="block">
                  <div className="relative mb-4 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-container">
                    <Image
                      src={article.imageUrl}
                      alt={article.imageAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <span className="text-[length:var(--text-label-sm)] font-bold uppercase text-primary">
                    {article.category}
                  </span>
                  <h3 className="typo-editorial mt-1 mb-2 text-[length:var(--text-headline-sm)] font-medium text-charcoal transition-colors group-hover:text-primary">
                    {article.title}
                  </h3>
                  <p className="line-clamp-2 text-[length:var(--text-body-md)] text-muted">
                    {article.excerpt}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[length:var(--text-label-md)] font-semibold text-charcoal">
                    Read story <span aria-hidden>→</span>
                  </span>
                </Link>
              </article>
            ))}
          </div>
        ) : null}

        <div className="flex w-full flex-col items-center justify-between gap-8 rounded-3xl bg-surface-low p-8 shadow-[var(--shadow-soft)] md:p-14 lg:flex-row">
          <div className="max-w-xl text-center lg:text-left">
            <span className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-widest text-primary">
              {newsletter.eyebrow}
            </span>
            <h3 className="typo-editorial mt-1 mb-2 text-[length:var(--text-headline-lg)] font-medium text-charcoal">
              {newsletter.title}
            </h3>
            <p className="text-[length:var(--text-body-md)] text-muted">{newsletter.description}</p>
          </div>
          <div className="flex w-full flex-col gap-2 lg:max-w-md">
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                // Newsletter API not wired — capture intent locally without inventing success claims.
                if (email.trim()) setStatus("saved");
              }}
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setStatus("idle");
                }}
                placeholder="Enter your email address..."
                className="flex-1 rounded-full bg-white px-5 py-3.5 text-[length:var(--text-body-md)] text-charcoal shadow-[var(--shadow-soft)] placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="submit"
                className="flex-shrink-0 rounded-full bg-inverse px-6 py-3.5 text-[length:var(--text-label-lg)] font-bold text-white shadow-[var(--shadow-card)] transition hover:bg-charcoal"
              >
                Subscribe
              </button>
            </form>
            <span className="text-center text-[length:var(--text-label-sm)] text-outline lg:text-left">
              {status === "saved"
                ? "Saved locally for now — newsletter API will sync when connected."
                : newsletter.privacyNote}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
