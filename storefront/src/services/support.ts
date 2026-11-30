import { faqItems } from "@/data/fixtures/support";
import type {
  FaqItem,
  SupportTicketPayload,
  SupportTicketResult,
} from "@/types/content";

export function searchFaqs(query: string): FaqItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return faqItems;
  return faqItems.filter((item) => {
    const hay = `${item.question} ${item.answer} ${item.tags.join(" ")} ${item.category}`.toLowerCase();
    return q.split(/\s+/).every((token) => hay.includes(token));
  });
}

/**
 * Development support ticket adapter.
 * Confirmation only after this adapter accepts the payload.
 */
export async function submitSupportTicket(
  payload: SupportTicketPayload,
): Promise<SupportTicketResult> {
  await new Promise((r) => setTimeout(r, 250));
  const fieldErrors: Record<string, string> = {};
  if (payload.name.trim().length < 2) fieldErrors.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    fieldErrors.email = "Enter a valid email.";
  }
  if (payload.subject.trim().length < 3) fieldErrors.subject = "Enter a subject.";
  if (payload.message.trim().length < 10) {
    fieldErrors.message = "Please provide a bit more detail.";
  }
  if (Object.keys(fieldErrors).length) {
    return {
      ok: false,
      source: "fixture",
      message: "Fix the highlighted fields.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    source: "fixture",
    ticketId: `SUP-FIX-${Math.floor(100000 + Math.random() * 900000)}`,
    message: payload.escalateFromAi
      ? "Escalation received by the development support adapter. A human agent will follow up when live support is connected."
      : "Support request accepted by the development adapter. This is not a live ticket system yet.",
  };
}
