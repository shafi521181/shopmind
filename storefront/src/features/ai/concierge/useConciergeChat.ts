"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/providers/AuthProvider";
import {
  liveAiChat,
  liveAiCompare,
  liveGetAiSession,
  liveStartAiSession,
} from "@/services/live/ai-api";
import { followUps, parseComparison, parseHistory, parseProducts } from "./parse";
import { clearConciergeToken, readConciergeMessages, readConciergeToken, writeConciergeSession } from "./session-storage";
import type { ConciergeMessage, ConciergeProvider } from "./types";

function ownerKey(userId: string | null): string {
  return userId ? `customer:${userId}` : "guest";
}

function withCachedProducts(history: ConciergeMessage[], cached: ConciergeMessage[]): ConciergeMessage[] {
  return history.map((message, index) => {
    const sameIndex = cached[index];
    const match = sameIndex && sameIndex.role === message.role && sameIndex.content === message.content
      ? sameIndex
      : cached.find((item) => item.role === message.role && item.content === message.content && item.products.length > 0);
    if (!match) return message;
    return { ...message, products: match.products, comparison: match.comparison ?? null };
  });
}
function messageId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `msg-${Date.now()}`;
}

export function useConciergeChat() {
  const { user, hydrated } = useAuth();
  const owner = ownerKey(user?.id ?? null);
  const [messages, setMessages] = useState<ConciergeMessage[]>([]);
  const [followUpPrompts, setFollowUpPrompts] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimitedUntil, setRateLimitedUntil] = useState<number | null>(null);
  const [provider, setProvider] = useState<ConciergeProvider | null>(null);
  const tokenRef = useRef<string | null>(null);
  const inFlight = useRef(false);
  const ownerRef = useRef(owner);
  ownerRef.current = owner;

  useEffect(() => {
    if (!hydrated) return;
    const token = readConciergeToken(owner);
    const cached = readConciergeMessages(owner);
    tokenRef.current = token;
    setMessages(cached);
    setFollowUpPrompts([]);
    setProvider(null);
    setError(null);
    if (!token) return;
    let cancelled = false;
    liveGetAiSession(token)
      .then((res) => {
        if (cancelled) return;
        const history = parseHistory(res.data);
        setMessages(history.length ? withCachedProducts(history, cached) : cached);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && [401, 403, 404, 422].includes(err.status)) {
          clearConciergeToken();
          tokenRef.current = null;
          if (err.status === 403) setError("This conversation is not available for the current account.");
          if (err.code === "ai_session_expired") setError("This conversation expired. Send a message to start a new one.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hydrated, owner]);

  const send = useCallback(async (raw: string) => {
    const text = raw.trim();
    if (!text || inFlight.current) return false;
    if (rateLimitedUntil && Date.now() < rateLimitedUntil) return false;

    inFlight.current = true;
    setSending(true);
    setError(null);
    const pendingId = messageId();
    setMessages((prev) => [...prev, { id: pendingId, role: "user", content: text, products: [] }]);

    const dropPending = () => setMessages((prev) => prev.filter((item) => item.id !== pendingId));

    try {
      let token = tokenRef.current;
      if (!token) {
        const started = await liveStartAiSession("en");
        token = started.data.session_token;
        if (!token) throw new ApiError("The assistant did not return a session.", 500);
        tokenRef.current = token;
        writeConciergeSession(ownerRef.current, token, readConciergeMessages(ownerRef.current));
      }
      const sessionToken = token;

      const res = await liveAiChat(sessionToken, text);
      const data = res.data;
      const reply = typeof data.message === "string" ? data.message.trim() : "";
      setProvider({
        mode: data.provider_mode === "openai" ? "openai" : "sandbox",
        liveModelCalled: data.live_model_called === true,
        fallbackReason: typeof data.fallback_reason === "string" ? data.fallback_reason : null,
      });
      setFollowUpPrompts(followUps(data.follow_ups));
      setMessages((prev) => {
        const next = [
          ...prev,
          {
            id: String(data.message_id ?? messageId()),
            role: "assistant" as const,
            content: reply || "The catalog assistant returned no text.",
            products: parseProducts(data.products),
          },
        ];
        writeConciergeSession(ownerRef.current, sessionToken, next);
        return next;
      });
      return true;
    } catch (err) {
      dropPending();
      if (err instanceof ApiError) {
        if (err.status === 429) {
          const wait = err.retryAfterSeconds && err.retryAfterSeconds > 0 ? err.retryAfterSeconds : 60;
          setRateLimitedUntil(Date.now() + wait * 1000);
          return false;
        }
        if (err.status === 403 || err.status === 404 || err.code === "ai_session_expired") {
          clearConciergeToken();
          tokenRef.current = null;
        }
        if (err.status === 401) setError("Sign in again, then resend. Your draft is still here.");
        else if (err.status === 403) setError("This conversation is not available for the current account. Your draft is still here.");
        else if (err.code === "ai_session_expired") setError("This conversation expired. Send again to start a new one. Your draft is still here.");
        else if (err.status === 422) setError(err.message || "That message could not be sent. Your draft is still here.");
        else if (err.status === 404) setError("That conversation was not found. Send again to start a new one. Your draft is still here.");
        else if (err.status >= 500) setError("The assistant could not answer. Your draft is still here.");
        else if (err.status === 0 || err.code === "network" || err.code === "timeout") setError("Network unavailable. Your draft is still here.");
        else setError(err.message || "The assistant could not answer. Your draft is still here.");
        return false;
      }
      setError("The assistant could not answer. Your draft is still here.");
      return false;
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }, [rateLimitedUntil]);

  const compare = useCallback(async (productIds: number[]) => {
    if (productIds.length < 2 || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setError(null);
    try {
      const res = await liveAiCompare(productIds);
      const comparison = parseComparison(res.data);
      setMessages((prev) => {
        const next = [...prev];
        for (let index = next.length - 1; index >= 0; index -= 1) {
          const current = next[index];
          if (current?.role === "assistant") {
            next[index] = { ...current, comparison };
            break;
          }
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Those products could not be compared.");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }, []);

  const reset = useCallback(() => {
    clearConciergeToken();
    tokenRef.current = null;
    inFlight.current = false;
    setMessages([]);
    setFollowUpPrompts([]);
    setProvider(null);
    setError(null);
    setRateLimitedUntil(null);
    setSending(false);
  }, []);

  return {
    messages,
    followUpPrompts,
    sending,
    error,
    rateLimitedUntil,
    provider,
    customerName: user?.name?.trim().split(/\s+/)[0] ?? null,
    send,
    compare,
    reset,
    dismissError: () => setError(null),
  };
}
