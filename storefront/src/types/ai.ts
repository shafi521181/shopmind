import type { ListingQuery, PaginatedProductResponse, Product } from "@/types/catalog";

export type AiLocaleHint = "en" | "bn" | "mixed" | "unknown";

export type ChatRole = "user" | "assistant" | "system";

export type ChatMessageStatus =
  | "pending"
  | "streaming"
  | "complete"
  | "error"
  | "cancelled";

export type AiRecommendation = {
  productId: string;
  product?: Product;
  rationale?: string;
  /** Only when service defines a meaningful match label */
  matchLabel?: string;
  confidence?: number;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  status: ChatMessageStatus;
  localeHint?: AiLocaleHint;
  recommendations?: AiRecommendation[];
  refinements?: string[];
  errorCode?: "unavailable" | "failed" | "aborted" | "empty";
};

export type AiSearchMode = "ai" | "keyword";

export type AiSearchIntent = {
  summary: string;
  constraints: { label: string; value: string }[];
  ambiguous?: boolean;
  ambiguityHint?: string;
};

export type AiSearchRequest = {
  q: string;
  mode?: AiSearchMode;
  listing?: Partial<ListingQuery>;
  signal?: AbortSignal;
};

export type AiSearchMatch = {
  product: Product;
  rationale?: string;
  matchLabel?: string;
  confidence?: number;
};

export type AiSearchResponse = {
  source: "fixture" | "api";
  status: "ok" | "ambiguous" | "empty" | "unavailable" | "error";
  mode: AiSearchMode;
  query: string;
  /** Present only when AI service returns an interpretation */
  intent?: AiSearchIntent;
  matches: AiSearchMatch[];
  /** Classic listing payload for structured filters / keyword fallback */
  listing?: PaginatedProductResponse;
  refinements: string[];
  message?: string;
};

export type AiAssistantRequest = {
  messages: Pick<ChatMessage, "role" | "content">[];
  localeHint?: AiLocaleHint;
  /** Optional auth subject for future persistence (Phase 19) */
  userId?: string | null;
  signal?: AbortSignal;
};

export type AiAssistantStreamChunk =
  | { type: "token"; text: string }
  | { type: "recommendations"; items: AiRecommendation[] }
  | { type: "refinements"; items: string[] }
  | { type: "done"; message: Omit<ChatMessage, "id" | "createdAt"> }
  | { type: "error"; code: ChatMessage["errorCode"]; message: string };

export type AiServiceCapabilities = {
  streaming: boolean;
  imageAttachments: boolean;
  conversationPersistence: boolean;
  bangla: boolean;
  english: boolean;
};
