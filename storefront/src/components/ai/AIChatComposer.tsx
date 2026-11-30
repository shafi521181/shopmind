"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function AIChatComposer({
  onSend,
  disabled,
  loading,
  placeholder = "Describe what you need…",
  className,
}: {
  onSend?: (message: string) => void;
  disabled?: boolean;
  loading?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const [value, setValue] = useState("");

  return (
    <form
      className={cn(
        "flex items-end gap-2 rounded-2xl border border-border bg-white p-2 shadow-[var(--shadow-card)]",
        className,
      )}
      onSubmit={(e) => {
        e.preventDefault();
        const next = value.trim();
        if (!next || disabled || loading) return;
        onSend?.(next);
        setValue("");
      }}
    >
      <label className="sr-only" htmlFor="ai-composer">
        Message ShopMind AI
      </label>
      <textarea
        id="ai-composer"
        rows={2}
        value={value}
        disabled={disabled || loading}
        placeholder={placeholder}
        className="min-h-11 flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2 text-[length:var(--text-body-md)] focus-visible:shadow-[var(--focus-ring)] disabled:opacity-60"
        onChange={(e) => setValue(e.target.value)}
      />
      <Button type="submit" size="md" loading={loading} disabled={disabled || !value.trim()}>
        Send
      </Button>
    </form>
  );
}
