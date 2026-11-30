import { aiFixturesAllowed, getAiCapabilities } from "@/config/ai";
import { detectLocaleHint, sanitizeAiText } from "@/lib/sanitize-ai-text";
import { searchProducts } from "@/services/catalog";
import { parseListingQuery } from "@/lib/listing-query";
import { fixtureProducts } from "@/data/fixtures/catalog";
import type {
  AiAssistantRequest,
  AiAssistantStreamChunk,
  AiRecommendation,
  ChatMessage,
} from "@/types/ai";

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const t = setTimeout(() => resolve(), ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

async function fixtureRecommendations(userText: string): Promise<AiRecommendation[]> {
  const budgetMatch = userText.replace(/,/g, "").match(/(\d{3,6})/);
  const maxPrice = budgetMatch ? Number(budgetMatch[1]) : undefined;
  const keywords = userText
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 2 && !/^\d+$/.test(t))
    .slice(0, 3)
    .join(" ");

  const listing = await searchProducts(
    parseListingQuery(
      {
        q: keywords || undefined,
        maxPrice: maxPrice != null ? String(maxPrice) : undefined,
        category: /headphone|earbud|audio|হেডফোন/i.test(userText)
          ? "audio-tech"
          : /silk|jamdani|kurta/i.test(userText)
            ? "fashion-silks"
            : undefined,
        pageSize: "3",
      },
      {
        sort: "relevance",
        page: 1,
        pageSize: 3,
        brand: [],
        availability: ["in_stock", "low_stock"],
      },
    ),
    { allowFixtures: true },
  );

  const items =
    listing.items.length > 0
      ? listing.items
      : fixtureProducts
          .filter((p) => p.availability !== "out_of_stock")
          .slice(0, 3);

  return items.map((product) => ({
    productId: product.id,
    product,
    rationale:
      "Suggested from catalog filters derived from your message. Confirm price and stock on the product page.",
    matchLabel: "Catalog shortlist",
  }));
}

function replyCopy(userText: string, locale: ReturnType<typeof detectLocaleHint>): string {
  const bn =
    locale === "bn" || locale === "mixed"
      ? "আমি ক্যাটালগের তথ্যের ভিত্তিতে সাহায্য করছি — স্টক/ওয়ারেন্টি নিশ্চিত করতে প্রোডাক্ট পেজ দেখুন।\n\n"
      : "";
  return sanitizeAiText(
    `${bn}I can help with shopping using catalog data only (fixture adapter). ` +
      `For “${userText.slice(0, 120)}”, here are grounded shortlist ideas when matches exist. ` +
      `I won’t invent specs, live stock, or warranty claims. You can keep browsing Shop anytime.`,
  );
}

/**
 * Streaming-ready assistant adapter (fixture until Phase 19).
 * Yields tokens then structured recommendations — browser talks only to this app layer.
 */
export async function* streamAssistantReply(
  request: AiAssistantRequest,
): AsyncGenerator<AiAssistantStreamChunk> {
  const lastUser = [...request.messages].reverse().find((m) => m.role === "user");
  const userText = sanitizeAiText(lastUser?.content ?? "");
  const locale = request.localeHint ?? detectLocaleHint(userText);

  if (!userText) {
    yield {
      type: "error",
      code: "empty",
      message: "Type a shopping question to continue.",
    };
    return;
  }

  if (!aiFixturesAllowed()) {
    yield {
      type: "error",
      code: "unavailable",
      message:
        "ShopMind AI is unavailable right now. Continue with Shop, filters, and checkout — classic shopping still works.",
    };
    return;
  }

  try {
    const text = replyCopy(userText, locale);
    const words = text.split(/(\s+)/);
    let assembled = "";
    for (const part of words) {
      await sleep(18, request.signal);
      assembled += part;
      yield { type: "token", text: part };
    }

    const items = await fixtureRecommendations(userText);
    if (request.signal?.aborted) throw new DOMException("Aborted", "AbortError");

    if (items.length) {
      yield { type: "recommendations", items };
    }

    const refinements =
      locale === "bn"
        ? ["বাজেট কমাও", "শুধু ইন-স্টক", "তুলনা করি", "হেল্পে যাই"]
        : [
            "Tighten the budget",
            "Only in-stock",
            "Compare these",
            "Escalate to human support",
          ];
    yield { type: "refinements", items: refinements };

    const message: Omit<ChatMessage, "id" | "createdAt"> = {
      role: "assistant",
      content: assembled,
      status: "complete",
      localeHint: locale,
      recommendations: items,
      refinements,
    };
    yield { type: "done", message };

    // Optional persistence hook — no-op unless capability + userId (Phase 19)
    const caps = getAiCapabilities();
    if (caps.conversationPersistence && request.userId) {
      // Documented stub: server persistence arrives with real AI services.
      void request.userId;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      yield { type: "error", code: "aborted", message: "Response cancelled." };
      return;
    }
    yield {
      type: "error",
      code: "failed",
      message: "Assistant failed. Retry or continue shopping without AI.",
    };
  }
}

export async function sendAssistantMessage(
  request: AiAssistantRequest,
): Promise<ChatMessage> {
  let content = "";
  let recommendations: AiRecommendation[] | undefined;
  let refinements: string[] | undefined;
  let errorCode: ChatMessage["errorCode"];
  let status: ChatMessage["status"] = "complete";

  for await (const chunk of streamAssistantReply(request)) {
    if (chunk.type === "token") content += chunk.text;
    if (chunk.type === "recommendations") recommendations = chunk.items;
    if (chunk.type === "refinements") refinements = chunk.items;
    if (chunk.type === "done") {
      return {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        ...chunk.message,
        content: sanitizeAiText(chunk.message.content),
      };
    }
    if (chunk.type === "error") {
      errorCode = chunk.code;
      status = chunk.code === "aborted" ? "cancelled" : "error";
      content = chunk.message;
    }
  }

  return {
    id: crypto.randomUUID(),
    role: "assistant",
    content: sanitizeAiText(content),
    createdAt: new Date().toISOString(),
    status,
    errorCode,
    recommendations,
    refinements,
  };
}
