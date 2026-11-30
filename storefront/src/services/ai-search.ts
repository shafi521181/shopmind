import { aiFixturesAllowed } from "@/config/ai";
import { parseListingQuery } from "@/lib/listing-query";
import { detectLocaleHint, sanitizeAiText } from "@/lib/sanitize-ai-text";
import { searchProducts } from "@/services/catalog";
import type {
  AiSearchIntent,
  AiSearchMatch,
  AiSearchRequest,
  AiSearchResponse,
} from "@/types/ai";
import type { ListingQuery } from "@/types/catalog";

function looksNaturalLanguage(q: string): boolean {
  const t = q.trim();
  if (t.length >= 24) return true;
  if (detectLocaleHint(t) === "bn" || detectLocaleHint(t) === "mixed") return true;
  return /\b(under|for|with|need|want|gift|budget|চাই|দরকার)\b/i.test(t);
}

function extractBudgetMax(q: string): number | undefined {
  const m = q.replace(/,/g, "").match(/(?:৳|tk|bdt)?\s*(\d{3,6})/i);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

const STOP = new Set([
  "i",
  "me",
  "my",
  "a",
  "an",
  "the",
  "and",
  "or",
  "for",
  "with",
  "from",
  "under",
  "over",
  "need",
  "want",
  "looking",
  "please",
  "that",
  "this",
  "have",
  "must",
  "into",
  "about",
  "some",
  "any",
  "tk",
  "bdt",
  "taka",
]);

/** Reduce NL sentences to catalog-friendly keyword seeds. */
function extractCatalogKeywords(q: string): string {
  const tokens = q
    .toLowerCase()
    .replace(/৳/g, " ")
    .split(/[^\p{L}\p{N}]+/u)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !STOP.has(t) && !/^\d+$/.test(t));
  return tokens.slice(0, 4).join(" ");
}

function buildIntent(q: string, listing: ListingQuery): AiSearchIntent | undefined {
  if (!looksNaturalLanguage(q)) return undefined;

  const constraints: AiSearchIntent["constraints"] = [];
  const locale = detectLocaleHint(q);
  if (locale === "bn" || locale === "mixed") {
    constraints.push({ label: "Language", value: locale === "bn" ? "Bangla" : "Mixed" });
  }
  if (listing.maxPrice != null) {
    constraints.push({ label: "Budget max", value: `৳${listing.maxPrice.toLocaleString("en-BD")}` });
  }
  if (/headphone|হেডফোন|earbuds|earbud|anc|noise/i.test(q)) {
    constraints.push({ label: "Category cue", value: "Audio (from query text)" });
  }
  if (/silk|jamdani|jamdani|kurta|সিল্ক/i.test(q)) {
    constraints.push({ label: "Category cue", value: "Fashion (from query text)" });
  }

  const ambiguous = q.trim().split(/\s+/).length <= 2 && !listing.maxPrice;
  return {
    summary: sanitizeAiText(
      ambiguous
        ? `We understood a broad request for “${q.trim()}”. Add budget, category, or use-case to refine.`
        : `Interpreted shopping request grounded in catalog filters derived from your words — not live inventory claims.`,
    ),
    constraints,
    ambiguous,
    ambiguityHint: ambiguous
      ? "Try adding a budget, category, or use case (e.g. commute headphones under ৳15,000)."
      : undefined,
  };
}

function scoreMatch(productTitle: string, q: string): { confidence?: number; matchLabel?: string } {
  const tokens = q
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 2);
  if (!tokens.length) return {};
  const title = productTitle.toLowerCase();
  const hits = tokens.filter((t) => title.includes(t)).length;
  if (!hits) return {};
  const confidence = Math.min(0.95, hits / Math.min(tokens.length, 4));
  if (confidence < 0.35) return {};
  return {
    confidence,
    matchLabel: confidence >= 0.7 ? "Strong catalog match" : "Partial catalog match",
  };
}

function rationaleFor(productTitle: string, q: string): string | undefined {
  const scored = scoreMatch(productTitle, q);
  if (!scored.matchLabel) {
    return "Included from keyword/catalog filters for this query.";
  }
  return `${scored.matchLabel} based on title tokens from your query — verify price and stock on the product page.`;
}

/**
 * Development AI search adapter.
 * Phase 19 replaces fixture path with server-side AI + catalog retrieval.
 * Browser never calls OpenAI directly.
 */
export async function runAiSearch(
  request: AiSearchRequest,
): Promise<AiSearchResponse> {
  const q = sanitizeAiText(request.q || "");
  if (!q) {
    return {
      source: "fixture",
      status: "empty",
      mode: "keyword",
      query: "",
      matches: [],
      refinements: [
        "Wireless headphones under ৳15,000",
        "Festive jamdani under ৳20,000",
        "Stoneware gifts under ৳8,000",
      ],
      message: "Enter a search to begin. Classic shop browse still works without AI.",
    };
  }

  if (request.signal?.aborted) {
    return {
      source: "fixture",
      status: "error",
      mode: request.mode ?? "ai",
      query: q,
      matches: [],
      refinements: [],
      message: "Search cancelled.",
    };
  }

  if (!aiFixturesAllowed()) {
    return {
      source: "api",
      status: "unavailable",
      mode: request.mode ?? "ai",
      query: q,
      matches: [],
      refinements: [],
      message:
        "AI search is unavailable. Use Shop filters or try again when the AI service is online.",
    };
  }

  const budget = extractBudgetMax(q);
  const mode: AiSearchResponse["mode"] =
    request.mode === "keyword" || !looksNaturalLanguage(q) ? "keyword" : "ai";

  const catalogQ =
    mode === "ai" ? extractCatalogKeywords(q) || q.split(/\s+/)[0] || q : q;

  const listingQuery = parseListingQuery(
    {
      q: catalogQ,
      category: request.listing?.category,
      minPrice:
        request.listing?.minPrice != null
          ? String(request.listing.minPrice)
          : undefined,
      maxPrice:
        request.listing?.maxPrice != null
          ? String(request.listing.maxPrice)
          : budget != null
            ? String(budget)
            : undefined,
      sort: request.listing?.sort,
      page: request.listing?.page != null ? String(request.listing.page) : undefined,
      pageSize:
        request.listing?.pageSize != null
          ? String(request.listing.pageSize)
          : undefined,
    },
    {
      brand: request.listing?.brand ?? [],
      availability: request.listing?.availability ?? [],
      attributes: request.listing?.attributes,
      sort: request.listing?.sort ?? "relevance",
      page: request.listing?.page ?? 1,
      pageSize: request.listing?.pageSize ?? 12,
    },
  );

  // Prefer audio category when clearly audio-related NL
  if (!listingQuery.category && /headphone|earbud|speaker|audio|হেডফোন/i.test(q)) {
    listingQuery.category = "audio-tech";
  }
  if (!listingQuery.category && /jamdani|silk|kurta|সিল্ক/i.test(q)) {
    listingQuery.category = "fashion-silks";
  }

  const listing = await searchProducts(listingQuery, { allowFixtures: true });

  if (request.signal?.aborted) {
    return {
      source: "fixture",
      status: "error",
      mode,
      query: q,
      matches: [],
      refinements: [],
      message: "Search cancelled.",
    };
  }

  const intent = mode === "ai" ? buildIntent(q, listingQuery) : undefined;

  const matches: AiSearchMatch[] = listing.items.map((product) => {
    const scored = scoreMatch(product.title, q);
    return {
      product,
      rationale: mode === "ai" ? rationaleFor(product.title, q) : undefined,
      matchLabel: scored.matchLabel,
      confidence: scored.confidence,
    };
  });

  if (!matches.length) {
    return {
      source: "fixture",
      status: intent?.ambiguous ? "ambiguous" : "empty",
      mode,
      query: q,
      intent,
      matches: [],
      listing,
      refinements: [
        "Clear filters and try a shorter keyword",
        "Browse /shop without AI",
        "Ask ShopMind AI for help",
      ],
      message: intent?.ambiguous
        ? intent.ambiguityHint
        : "No catalog matches for this query. We won’t invent products.",
    };
  }

  return {
    source: "fixture",
    status: intent?.ambiguous ? "ambiguous" : "ok",
    mode,
    query: q,
    intent,
    matches,
    listing,
    refinements:
      mode === "ai"
        ? [
            "Show only in-stock",
            "Lower budget by ৳2,000",
            "Compare top two",
            q.includes("ANC") || /noise/i.test(q)
              ? "Prefer ANC models"
              : "Add noise cancelling preference",
          ]
        : ["Try AI interpretation", "Open filters", "Browse categories"],
  };
}
