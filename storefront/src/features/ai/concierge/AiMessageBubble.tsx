"use client";

import { AiProductRecommendations } from "./AiProductRecommendations";
import type { ConciergeMessage } from "./types";

export function AiMessageBubble({
  message,
  pending,
  onAdd,
  onCompare,
}: {
  message: ConciergeMessage;
  pending?: boolean;
  onAdd: (variantId: number) => Promise<void> | void;
  onCompare?: (productIds: number[]) => void;
}) {
  const isUser = message.role === "user";
  return (
    <div className={isUser ? "flex items-start justify-end gap-space-sm" : "flex items-start gap-space-sm"}>
      {!isUser ? (
        <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container">
          <span className="material-symbols-outlined text-[14px] text-on-primary" aria-hidden>auto_awesome</span>
        </div>
      ) : null}
      <div className={isUser ? "flex max-w-[85%] flex-col items-end gap-space-xs" : "flex max-w-[90%] flex-col gap-space-sm"}>
        <div
          className={
            isUser
              ? "rounded-xl rounded-tr-sm bg-inverse-surface p-space-md text-inverse-on-surface shadow-sm"
              : "flex flex-col gap-space-sm rounded-xl rounded-tl-sm bg-surface-container-low p-space-md text-on-surface shadow-sm"
          }
        >
          <p className="whitespace-pre-wrap break-words font-body-md text-body-md leading-relaxed">{message.content}</p>
          {!isUser ? (
            <AiProductRecommendations
              products={message.products}
              comparison={message.comparison}
              pending={pending}
              onAdd={onAdd}
              onCompare={onCompare}
            />
          ) : null}
        </div>
        <span className="px-1 font-label-sm text-on-surface-variant">{isUser ? "You" : "Catalog assistant"}</span>
      </div>
      {isUser ? (
        <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary">
          <span className="material-symbols-outlined text-[13px] text-on-primary" aria-hidden>person</span>
        </div>
      ) : null}
    </div>
  );
}
