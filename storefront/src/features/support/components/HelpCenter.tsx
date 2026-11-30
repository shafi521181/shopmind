"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { helpCategories, verifiedSupportChannels } from "@/data/fixtures/support";
import { searchFaqs } from "@/services/support";
import { Input } from "@/components/ui/Input";
import { Accordion } from "@/components/ui/Accordion";
import { EmptyState } from "@/components/ui/EmptyState";
import { SupportTicketForm } from "./SupportTicketForm";
import { AIEntryPoint } from "@/components/ai/AIEntryPoint";

export function HelpCenter() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const [q, setQ] = useState(initialQ);
  const faqs = useMemo(() => searchFaqs(q), [q]);

  return (
    <div className="space-y-10">
      <header className="max-w-2xl space-y-3">
        <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">Help center</h1>
        <p className="text-[length:var(--text-body-md)] text-gray">
          Search FAQs, track orders, or contact verified support channels. AI can escalate to a
          human — it does not invent policy facts.
        </p>
        <Input
          label="Search help"
          name="help_q"
          value={q}
          placeholder="e.g. track order, returns, password"
          onChange={(e) => setQ(e.target.value)}
        />
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {helpCategories.map((cat) => (
          <Link
            key={cat.id}
            href={cat.href}
            className="rounded-2xl border border-border bg-white p-5 shadow-[var(--shadow-soft)] transition hover:border-ai-violet/40"
          >
            <h2 className="text-[length:var(--text-label-lg)] font-semibold">{cat.title}</h2>
            <p className="mt-2 text-[length:var(--text-body-md)] text-gray">{cat.description}</p>
          </Link>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">FAQs</h2>
          <Link href="/help/faq" className="font-semibold text-ai-violet">
            Browse all FAQs
          </Link>
        </div>
        {faqs.length ? (
          <Accordion
            type="multiple"
            items={faqs.map((f) => ({
              id: f.id,
              title: f.question,
              content: f.answer,
            }))}
          />
        ) : (
          <EmptyState
            title="No FAQ matches"
            description="Try different keywords or open a support request below."
          />
        )}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-border bg-white p-5">
          <h2 className="text-[length:var(--text-headline-sm)] font-semibold">
            Verified support channels
          </h2>
          <ul className="space-y-3">
            {verifiedSupportChannels
              .filter((c) => c.verified)
              .map((channel) => (
                <li key={channel.id}>
                  <a href={channel.href} className="font-semibold text-ai-violet">
                    {channel.label}
                  </a>
                  <p className="text-[length:var(--text-label-md)] text-gray">{channel.detail}</p>
                </li>
              ))}
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <AIEntryPoint href="/ai" label="Ask AI first" />
            <Link href="/orders/track" className="font-semibold text-charcoal">
              Track an order
            </Link>
          </div>
        </div>
        <SupportTicketForm />
      </section>
    </div>
  );
}
