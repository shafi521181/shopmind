"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AI_SESSION_STORAGE_KEY, getAiCapabilities } from "@/config/ai";
import { detectLocaleHint, sanitizeAiText } from "@/lib/sanitize-ai-text";
import { streamAssistantReply } from "@/services/ai-assistant";
import type { ChatMessage } from "@/types/ai";

const welcome: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi — I’m ShopMind AI. Describe what you need in English or Bangla. I’ll use catalog data only and never invent stock or warranty facts. You can leave anytime and keep shopping normally.",
  createdAt: new Date().toISOString(),
  status: "complete",
};

function loadSession(): ChatMessage[] {
  if (typeof window === "undefined") return [welcome];
  try {
    const raw = sessionStorage.getItem(AI_SESSION_STORAGE_KEY);
    if (!raw) return [welcome];
    const parsed = JSON.parse(raw) as ChatMessage[];
    return parsed.length ? parsed : [welcome];
  } catch {
    return [welcome];
  }
}

export function useAiConversation() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [hydrated, setHydrated] = useState(false);
  const [sending, setSending] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const capabilities = getAiCapabilities();

  useEffect(() => {
    setMessages(loadSession());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(AI_SESSION_STORAGE_KEY, JSON.stringify(messages));
  }, [messages, hydrated]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
    setSending(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.status === "streaming" || m.status === "pending"
          ? { ...m, status: "cancelled", content: m.content || "Cancelled." }
          : m,
      ),
    );
  }, []);

  const clear = useCallback(() => {
    cancel();
    setMessages([
      {
        ...welcome,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      },
    ]);
  }, [cancel]);

  const send = useCallback(async (raw: string) => {
    const text = sanitizeAiText(raw);
    if (!text || inFlightRef.current) return;

    inFlightRef.current = true;
    setSending(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
      status: "complete",
      localeHint: detectLocaleHint(text),
    };

    const assistantId = crypto.randomUUID();
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      status: "streaming",
      localeHint: userMsg.localeHint,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);

    const history = messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .filter((m) => m.status === "complete")
      .map((m) => ({ role: m.role, content: m.content }))
      .concat([{ role: "user" as const, content: text }]);

    try {
      for await (const chunk of streamAssistantReply({
        messages: history,
        localeHint: userMsg.localeHint,
        signal: controller.signal,
      })) {
        if (chunk.type === "token") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: sanitizeAiText(m.content + chunk.text),
                    status: "streaming",
                  }
                : m,
            ),
          );
        }
        if (chunk.type === "recommendations") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, recommendations: chunk.items }
                : m,
            ),
          );
        }
        if (chunk.type === "refinements") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, refinements: chunk.items } : m,
            ),
          );
        }
        if (chunk.type === "done") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    ...chunk.message,
                    id: assistantId,
                    createdAt: m.createdAt,
                    content: sanitizeAiText(chunk.message.content),
                    status: "complete",
                  }
                : m,
            ),
          );
        }
        if (chunk.type === "error") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: sanitizeAiText(chunk.message),
                    status: chunk.code === "aborted" ? "cancelled" : "error",
                    errorCode: chunk.code,
                  }
                : m,
            ),
          );
        }
      }
    } finally {
      inFlightRef.current = false;
      setSending(false);
      abortRef.current = null;
    }
  }, [messages]);

  const retryLast = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser || inFlightRef.current) return;
    // Drop trailing failed assistant message
    setMessages((prev) => {
      const copy = [...prev];
      while (
        copy.length &&
        copy[copy.length - 1]?.role === "assistant" &&
        (copy[copy.length - 1]?.status === "error" ||
          copy[copy.length - 1]?.status === "cancelled")
      ) {
        copy.pop();
      }
      return copy;
    });
    void send(lastUser.content);
  }, [messages, send]);

  return {
    messages,
    sending,
    hydrated,
    capabilities,
    send,
    cancel,
    clear,
    retryLast,
  };
}
