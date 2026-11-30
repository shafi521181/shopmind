"use client";

import Link from "next/link";
import type { ChatMessage } from "@/types/ai";
import { AIChatMessage } from "@/components/ai/AIChatMessage";
import { SuggestedPromptChips } from "@/components/ai/SuggestedPromptChips";
import { ChatRecommendationList } from "./ChatRecommendationList";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";

export function ConversationThread({
  messages,
  onPrompt,
  onRetry,
  onEscalate,
  disabled,
}: {
  messages: ChatMessage[];
  onPrompt?: (text: string) => void;
  onRetry?: () => void;
  onEscalate?: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4" aria-live="polite">
      {messages.map((message) => (
        <div key={message.id} className="space-y-2">
          {message.status === "streaming" && !message.content ? (
            <div className="space-y-2 pr-8">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-16 w-full max-w-md" />
            </div>
          ) : (
            <AIChatMessage
              role={message.role}
              content={
                message.content +
                (message.status === "streaming" ? " ▍" : "")
              }
            />
          )}

          {message.role === "assistant" && message.status === "error" ? (
            <ErrorState
              title="Assistant limitation"
              description={message.content}
              action={
                <div className="flex flex-wrap gap-2">
                  {onRetry ? (
                    <Button size="sm" variant="outline" onClick={onRetry}>
                      Retry
                    </Button>
                  ) : null}
                  {onEscalate ? (
                    <Button size="sm" variant="secondary" onClick={onEscalate}>
                      Human support
                    </Button>
                  ) : null}
                  <Link
                    href="/shop"
                    className="inline-flex h-9 items-center rounded-full px-4 text-[length:var(--text-label-md)] font-semibold text-ai-violet"
                  >
                    Continue shopping
                  </Link>
                </div>
              }
            />
          ) : null}

          {message.recommendations?.length ? (
            <ChatRecommendationList items={message.recommendations} />
          ) : null}

          {message.refinements?.length ? (
            <SuggestedPromptChips
              prompts={message.refinements}
              disabled={disabled}
              onSelect={onPrompt}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
