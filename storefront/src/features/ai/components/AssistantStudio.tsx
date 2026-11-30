"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSharedAiConversation } from "@/providers/AiConversationProvider";
import { ConversationThread } from "./ConversationThread";
import { AssistantComposer } from "./AssistantComposer";
import { SuggestedPromptChips } from "@/components/ai/SuggestedPromptChips";
import { Button } from "@/components/ui/Button";

const STARTERS = [
  "Wireless headphones under ৳15,000 for commute",
  "ঈদের জন্য ৫০০০ টাকার নিচে গিফট",
  "Festive jamdani stole options",
  "Compare in-stock bluetooth audio",
];

export function AssistantStudio() {
  const router = useRouter();
  const { messages, sending, send, cancel, clear, retryLast, capabilities } =
    useSharedAiConversation();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-ai-violet/20 bg-soft-violet/30 p-5">
          <p className="text-[length:var(--text-label-sm)] font-bold uppercase tracking-wide text-ai-violet">
            ShopMind AI Studio
          </p>
          <h1 className="mt-2 typo-editorial text-[length:var(--text-headline-lg)] text-charcoal">
            Conversational shopping
          </h1>
          <p className="mt-2 text-[length:var(--text-body-md)] text-gray">
            English & Bangla. Catalog-grounded answers only. Exit anytime to classic browse.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={clear}>
              New chat
            </Button>
            <Link
              href="/shop"
              className="inline-flex h-9 items-center rounded-full px-4 text-[length:var(--text-label-md)] font-semibold text-charcoal hover:bg-surface-low"
            >
              Exit to Shop
            </Link>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => router.push("/help")}
            >
              Human support
            </Button>
          </div>
          <ul className="mt-4 space-y-1 text-[length:var(--text-label-md)] text-outline">
            <li>Streaming UI: {capabilities.streaming ? "ready" : "off"}</li>
            <li>
              Image attach:{" "}
              {capabilities.imageAttachments ? "enabled" : "awaiting backend"}
            </li>
            <li>
              Persistence:{" "}
              {capabilities.conversationPersistence
                ? "opt-in when signed in"
                : "session only"}
            </li>
          </ul>
        </div>
        <div>
          <p className="mb-2 text-[length:var(--text-label-md)] font-semibold">Try asking</p>
          <SuggestedPromptChips
            prompts={STARTERS}
            disabled={sending}
            onSelect={(p) => void send(p)}
          />
        </div>
      </aside>

      <section className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl border border-border bg-warm-ivory shadow-[var(--shadow-soft)] lg:col-span-8">
        <div className="flex items-center justify-between border-b border-border bg-white px-4 py-3">
          <div>
            <p className="font-semibold text-charcoal">Conversation</p>
            <p className="text-[length:var(--text-label-sm)] text-gray">
              Session history on this device
            </p>
          </div>
          <Link href="/search" className="text-[length:var(--text-label-md)] font-semibold text-ai-violet">
            AI Search
          </Link>
        </div>
        <ConversationThread
          messages={messages}
          disabled={sending}
          onPrompt={(p) => void send(p)}
          onRetry={retryLast}
          onEscalate={() => router.push("/help")}
        />
        <div className="border-t border-border p-3">
          <AssistantComposer
            loading={sending}
            onSend={(m) => void send(m)}
            onCancel={cancel}
          />
        </div>
      </section>
    </div>
  );
}
