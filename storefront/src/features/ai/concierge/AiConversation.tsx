"use client";

import { useEffect, useRef } from "react";
import { AiMessageBubble } from "./AiMessageBubble";
import type { ConciergeMessage } from "./types";

export function AiConversation({
  messages,
  pending,
  onAdd,
  onCompare,
}: {
  messages: ConciergeMessage[];
  pending?: boolean;
  onAdd: (variantId: number) => Promise<void> | void;
  onCompare?: (productIds: number[]) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length, pending]);

  return (
    <div className="flex flex-col gap-space-md" aria-live="polite" aria-relevant="additions text">
      {messages.map((message) => (
        <AiMessageBubble
          key={message.id}
          message={message}
          pending={pending}
          onAdd={onAdd}
          onCompare={onCompare}
        />
      ))}
      {pending ? <p className="pl-8 font-label-sm text-on-surface-variant">Looking through the catalog…</p> : null}
      <div ref={endRef} />
    </div>
  );
}
