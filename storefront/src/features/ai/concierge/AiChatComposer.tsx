"use client";

import { forwardRef } from "react";
import type { ConciergeProvider } from "./types";

export const AiChatComposer = forwardRef<
  HTMLTextAreaElement,
  {
    draft: string;
    sending: boolean;
    rateLimited: boolean;
    provider: ConciergeProvider | null;
    onDraft: (value: string) => void;
    onSubmit: () => void;
  }
>(function AiChatComposer({ draft, sending, rateLimited, provider, onDraft, onSubmit }, ref) {
  const blocked = sending || rateLimited || !draft.trim();
  const status = provider?.liveModelCalled
    ? "Live model. Prices and stock are from the catalog."
    : provider?.fallbackReason
      ? `Catalog results. A live model was not used (${provider.fallbackReason.replaceAll("_", " ")}).`
      : "Published catalog. A live model was not called.";

  return (
    <div className="flex flex-col gap-space-xs bg-surface-container-lowest p-space-md pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
      <form
        className="flex items-end gap-space-xs rounded-xl bg-surface-container-low px-space-sm py-1.5 focus-within:ring-2 focus-within:ring-primary/20"
        onSubmit={(event) => {
          event.preventDefault();
          if (!blocked) onSubmit();
        }}
      >
        <button
          type="button"
          disabled
          title="Photo search is not available."
          aria-describedby="concierge-unsupported"
          className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-lg text-on-surface-variant opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden>photo_camera</span>
          <span className="sr-only">Photo search unavailable</span>
        </button>
        <button
          type="button"
          disabled
          title="Voice input is not available."
          aria-describedby="concierge-unsupported"
          className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-lg text-on-surface-variant opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden>mic</span>
          <span className="sr-only">Voice input unavailable</span>
        </button>
        <label htmlFor="concierge-composer" className="sr-only">
          Message the catalog assistant
        </label>
        <textarea
          id="concierge-composer"
          ref={ref}
          rows={1}
          value={draft}
          placeholder="Ask about products, price, or stock"
          className="max-h-28 min-h-8 flex-1 resize-none bg-transparent px-space-xs py-1 font-body-md text-body-md text-on-surface outline-none placeholder:text-outline-variant"
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          type="submit"
          disabled={blocked}
          aria-label={sending ? "Sending" : "Send message"}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden>
            {sending ? "progress_activity" : "arrow_upward"}
          </span>
        </button>
      </form>
      <p id="concierge-unsupported" className="sr-only">
        Photo search and voice input are not available.
      </p>
      <p className="px-space-xs pt-1 font-label-sm text-[11px] text-on-surface-variant">{status}</p>
    </div>
  );
});
