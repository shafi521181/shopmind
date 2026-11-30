"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { getAiCapabilities } from "@/config/ai";

export function AssistantComposer({
  onSend,
  onCancel,
  disabled,
  loading,
  placeholder = "Describe what you need… (English or বাংলা)",
  className,
}: {
  onSend?: (message: string) => void;
  onCancel?: () => void;
  disabled?: boolean;
  loading?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const [value, setValue] = useState("");
  const id = useId();
  const caps = getAiCapabilities();

  return (
    <form
      className={cn(
        "flex flex-col gap-2 rounded-2xl border border-border bg-white p-2 shadow-[var(--shadow-card)]",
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
      <div className="flex items-end gap-2">
        <label className="sr-only" htmlFor={id}>
          Message ShopMind AI
        </label>
        <textarea
          id={id}
          rows={2}
          value={value}
          disabled={disabled || loading}
          placeholder={placeholder}
          className="min-h-11 flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2 text-[length:var(--text-body-md)] focus:outline-none disabled:opacity-60"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {loading ? (
          <Button type="button" variant="outline" size="md" onClick={onCancel}>
            Stop
          </Button>
        ) : (
          <Button
            type="submit"
            size="md"
            disabled={disabled || loading || !value.trim()}
          >
            Send
          </Button>
        )}
      </div>
      {caps.imageAttachments ? (
        <label className="px-2 text-[length:var(--text-label-sm)] text-outline">
          <span className="sr-only">Attach image</span>
          <input type="file" accept="image/*" className="text-[length:var(--text-label-sm)]" />
        </label>
      ) : (
        <p className="px-2 text-[length:var(--text-label-sm)] text-outline">
          Image attach is hidden until the backend enables it. No API keys in the browser.
        </p>
      )}
    </form>
  );
}
