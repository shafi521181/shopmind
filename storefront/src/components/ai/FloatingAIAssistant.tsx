"use client";

import { AiConcierge } from "@/features/ai/concierge/AiConcierge";

/**
 * Storefront concierge. Talks only to the Laravel AI API — never OpenAI from the browser.
 * Hidden on full AI studio routes, which own their own chrome.
 */
export function FloatingAIAssistant() {
  return <AiConcierge />;
}
