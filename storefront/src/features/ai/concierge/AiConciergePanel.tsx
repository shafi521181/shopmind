"use client";

import { useEffect, useRef, useState } from "react";
import { AiBrowsingContext, useBrowsingLabel } from "./AiBrowsingContext";
import { AiChatComposer } from "./AiChatComposer";
import { AiConciergeHeader } from "./AiConciergeHeader";
import { AiConversation } from "./AiConversation";
import { AiErrorState } from "./AiErrorState";
import { AiRateLimitNotice } from "./AiRateLimitNotice";
import { AiSuggestedPrompts } from "./AiSuggestedPrompts";
import { AiWelcomeMessage } from "./AiWelcomeMessage";
import { SUPPORTED_PROMPTS } from "./prompts";
import type { ConciergeMessage, ConciergeProvider } from "./types";

export function AiConciergePanel({
  customerName,
  messages,
  followUpPrompts,
  sending,
  error,
  rateLimitedUntil,
  provider,
  onClose,
  onSend,
  onAdd,
  onCompare,
  onDismissError,
}: {
  customerName: string | null;
  messages: ConciergeMessage[];
  followUpPrompts: string[];
  sending: boolean;
  error: string | null;
  rateLimitedUntil: number | null;
  provider: ConciergeProvider | null;
  onClose: () => void;
  onSend: (text: string) => Promise<boolean>;
  onAdd: (variantId: number) => Promise<void> | void;
  onCompare: (productIds: number[]) => void;
  onDismissError: () => void;
}) {
  const browsing = useBrowsingLabel();
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const hasUser = messages.some((message) => message.role === "user");
  const prompts = hasUser ? followUpPrompts : SUPPORTED_PROMPTS;
  const rateLimited = Boolean(rateLimitedUntil && rateLimitedUntil > now);

  useEffect(() => {
    composerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!rateLimitedUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitedUntil]);

  const submit = (text: string) => {
    const value = text.trim();
    if (!value) return;
    setDraft(value);
    void onSend(value).then((ok) => {
      if (ok) setDraft("");
    });
  };

  return (
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="concierge-title"
      data-concierge-panel
      className="fixed z-[60] flex flex-col overflow-hidden bg-surface-container-lowest motion-reduce:transition-none max-md:inset-x-0 max-md:bottom-0 max-md:h-[100dvh] max-md:w-full md:bottom-6 md:right-8 md:h-[720px] md:max-h-[calc(100vh-5rem)] md:w-[440px] md:max-w-[calc(100vw-2rem)] md:rounded-xl"
      style={{ boxShadow: "0 24px 60px -12px rgba(26, 28, 26, 0.25), 0 0 0 1px rgba(86, 52, 217, 0.12)" }}
    >
      <AiConciergeHeader onClose={onClose} />
      <AiBrowsingContext label={browsing} />
      <div className="flex min-h-0 flex-1 flex-col gap-space-md overflow-y-auto overflow-x-hidden bg-surface/50 p-space-md">
        <AiWelcomeMessage customerName={customerName} />
        <AiSuggestedPrompts prompts={prompts} disabled={sending || rateLimited} onSelect={submit} />
        <AiConversation messages={messages} pending={sending} onAdd={onAdd} onCompare={onCompare} />
        <AiErrorState message={error} onDismiss={onDismissError} />
      </div>
      <div className="bg-surface-container-lowest px-space-md empty:hidden">
        <AiRateLimitNotice until={rateLimited ? rateLimitedUntil : null} />
      </div>
      <AiChatComposer
        ref={composerRef}
        draft={draft}
        sending={sending}
        rateLimited={rateLimited}
        provider={provider}
        onDraft={setDraft}
        onSubmit={() => submit(draft)}
      />
    </aside>
  );
}
