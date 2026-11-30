"use client";

import { cn } from "@/lib/cn";

export function SuggestedPromptChips({
  prompts,
  onSelect,
  className,
  disabled,
}: {
  prompts: string[];
  onSelect?: (prompt: string) => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          disabled={disabled}
          className="min-h-10 rounded-full border border-border bg-white px-3 text-left text-[length:var(--text-label-md)] text-charcoal transition hover:border-ai-violet/40 hover:bg-soft-violet disabled:opacity-50"
          onClick={() => onSelect?.(prompt)}
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
