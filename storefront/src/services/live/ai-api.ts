import { apiClient, type ApiData } from "@/lib/api-client";
import { env } from "@/config/env";
import { getCartToken } from "@/lib/api-client";

export async function liveStartAiSession(locale = "en") {
  return apiClient<ApiData<{ session_token: string; status?: string }>>({
    path: "/ai/sessions",
    method: "POST",
    csrf: true,
    body: { locale },
  });
}

export async function liveGetAiSession(sessionToken: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/ai/sessions/${encodeURIComponent(sessionToken)}`,
  });
}

export async function liveAiChat(sessionToken: string, message: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/ai/sessions/${encodeURIComponent(sessionToken)}/chat`,
    method: "POST",
    csrf: true,
    body: { message },
    timeoutMs: 30000,
  });
}

export async function liveAiSearch(query: string) {
  return apiClient<ApiData<{ products?: unknown[]; note?: string }>>({
    path: `/ai/search?q=${encodeURIComponent(query)}`,
    timeoutMs: 20000,
  });
}

export async function liveAiCompare(productIds: number[]) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/ai/compare",
    method: "POST",
    csrf: true,
    body: { product_ids: productIds },
  });
}

/** Session-bound recommendations — never invent scores client-side. */
export async function liveAiRecommend(
  sessionToken: string,
  query: string,
  options?: { budget_minor?: number; category?: string; brand?: string },
) {
  return apiClient<
    ApiData<{
      products?: Array<{ id?: number; slug?: string; name?: string }>;
      items?: Array<{ id?: number; slug?: string; name?: string }>;
      note?: string;
    }>
  >({
    path: "/ai/recommend",
    method: "POST",
    csrf: true,
    body: {
      q: query,
      session_token: sessionToken,
      ...(options ?? {}),
    },
    timeoutMs: 30000,
  });
}

export async function liveAiEscalate(sessionToken: string, note?: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/ai/sessions/${encodeURIComponent(sessionToken)}/escalate`,
    method: "POST",
    csrf: true,
    body: { note },
  });
}

/** Browser SSE helper — returns Response for streaming consumers. */
export async function liveAiStream(sessionToken: string, message: string): Promise<Response> {
  const xsrf =
    typeof document !== "undefined"
      ? document.cookie
          .split("; ")
          .find((r) => r.startsWith("XSRF-TOKEN="))
          ?.split("=")
          .slice(1)
          .join("=")
      : undefined;

  return fetch(`${env.apiBaseUrl}/ai/sessions/${encodeURIComponent(sessionToken)}/stream`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...(xsrf ? { "X-XSRF-TOKEN": decodeURIComponent(xsrf) } : {}),
      ...(getCartToken() ? { "X-Cart-Token": getCartToken()! } : {}),
    },
    body: JSON.stringify({ message }),
  });
}
