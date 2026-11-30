"use client";

import { useRouter } from "next/navigation";
import { SuggestedPromptChips } from "@/components/ai/SuggestedPromptChips";
import { AIEntryPoint } from "@/components/ai/AIEntryPoint";

export function AiListingSuggestions({
  prompts,
}: {
  prompts: { label: string; href: string }[];
}) {
  const router = useRouter();

  return (
    <div className="rounded-2xl border border-ai-violet/20 bg-soft-violet/40 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
            AI suggestions
          </p>
          <p className="text-[length:var(--text-body-md)] text-gray">
            Optional prompts — standard filters remain the source of truth.
          </p>
        </div>
        <AIEntryPoint href="/ai" label="Open AI" variant="chip" />
      </div>
      <SuggestedPromptChips
        prompts={prompts.map((p) => p.label)}
        onSelect={(label) => {
          const match = prompts.find((p) => p.label === label);
          router.push(match?.href ?? `/search?q=${encodeURIComponent(label)}`);
        }}
      />
    </div>
  );
}
