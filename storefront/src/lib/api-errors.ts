import { ApiError } from "@/lib/api-client";

export type FailureKind =
  | "timeout"
  | "network"
  | "auth"
  | "forbidden"
  | "validation"
  | "conflict"
  | "not_found"
  | "payment_unknown"
  | "search_unavailable"
  | "ai_unavailable"
  | "inventory_conflict"
  | "unknown";

export function classifyFailure(err: unknown): FailureKind {
  if (!(err instanceof ApiError)) {
    if (err instanceof Error && /search/i.test(err.message)) return "search_unavailable";
    if (err instanceof Error && /ai|assistant/i.test(err.message)) return "ai_unavailable";
    return "unknown";
  }
  if (err.code === "timeout" || err.status === 408) return "timeout";
  if (err.code === "network" || err.status === 0) return "network";
  if (err.status === 401) return "auth";
  if (err.status === 403) return "forbidden";
  if (err.status === 404) return "not_found";
  if (err.status === 409) return "conflict";
  if (err.status === 422) {
    const msg = `${err.message} ${JSON.stringify(err.payload ?? {})}`.toLowerCase();
    if (msg.includes("stock") || msg.includes("inventory") || msg.includes("reservation")) {
      return "inventory_conflict";
    }
    if (msg.includes("payment")) return "payment_unknown";
    return "validation";
  }
  if (err.status >= 500) {
    const msg = err.message.toLowerCase();
    if (msg.includes("search") || msg.includes("meilisearch")) return "search_unavailable";
    if (msg.includes("ai") || msg.includes("openai")) return "ai_unavailable";
  }
  return "unknown";
}

export function errorMessage(err: unknown, fallback = "Request failed"): string {
  if (err instanceof ApiError) {
    const kind = classifyFailure(err);
    if (kind === "auth") return "Session expired. Please sign in again.";
    if (kind === "forbidden") return "You do not have access to this resource.";
    if (kind === "timeout") return "The request timed out. Please retry.";
    if (kind === "network") return "Network unavailable. Check your connection.";
    if (kind === "conflict") {
      return err.message
        ? `${err.message} — reload and retry.`
        : "Conflict detected — reload and retry.";
    }
    if (kind === "validation") {
      const payload = err.payload as { message?: string; errors?: Record<string, string[]> } | undefined;
      const first = payload?.errors ? Object.values(payload.errors)[0]?.[0] : undefined;
      return first ?? payload?.message ?? err.message ?? "Validation failed";
    }
    if (kind === "inventory_conflict") {
      return "Inventory changed while you were checking out. Review your cart and retry.";
    }
    if (kind === "payment_unknown") {
      return "Payment status is unknown. Do not retry payment until confirmed.";
    }
    if (kind === "search_unavailable") return "Search is temporarily unavailable.";
    if (kind === "ai_unavailable") return "AI assistance is temporarily unavailable.";
    return err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export function userFacingFailureCopy(kind: FailureKind): string {
  switch (kind) {
    case "timeout":
      return "The service took too long to respond.";
    case "network":
      return "We could not reach the API.";
    case "auth":
      return "Your session expired.";
    case "search_unavailable":
      return "Product search is unavailable right now.";
    case "ai_unavailable":
      return "AI features are unavailable right now.";
    case "payment_unknown":
      return "Payment result is pending confirmation.";
    case "inventory_conflict":
      return "Stock changed — refresh your cart.";
    case "conflict":
      return "A conflicting update was detected.";
    default:
      return "Something went wrong.";
  }
}
