import { env } from "@/config/env";
import { ApiError, ensureCsrfCookie } from "@/lib/api-client";

export type VisualSearchProduct = {
  id: number;
  name?: string;
  title?: string;
  slug: string;
  visual_score?: number | null;
  price_amount_minor?: number;
  currency_code?: string;
  availability?: string;
  image_url?: string | null;
  image_alt?: string | null;
  brand?: { name?: string } | null;
  relevance_note?: string;
};

export type VisualSearchResponse = {
  query: {
    retained: boolean;
    mime?: string;
    width?: number;
    height?: number;
    size_bytes?: number;
  };
  provider: string;
  model: string;
  feature_kind: string;
  neural_quality: string;
  visual_available: boolean;
  result_count: number;
  products: VisualSearchProduct[];
  live_ai_called: boolean;
  note?: string;
  empty_reason?: string;
};

export type VisualSearchStatus = {
  enabled: boolean;
  visual_available: boolean;
  feature_kind: string;
  neural_quality: string;
  retains_uploads: boolean;
  allowed_mimes: string[];
  max_upload_bytes: number;
  note?: string;
};

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

export async function fetchVisualSearchStatus(signal?: AbortSignal): Promise<VisualSearchStatus | null> {
  try {
    const res = await fetch(`${env.apiBaseUrl}/ai/visual-search/status`, {
      credentials: "include",
      headers: { Accept: "application/json" },
      signal,
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as { data: VisualSearchStatus };
    return payload.data;
  } catch {
    return null;
  }
}

export async function runVisualSearch(
  file: File,
  filters: { category?: string; brand?: string; limit?: number } = {},
  signal?: AbortSignal,
): Promise<VisualSearchResponse> {
  await ensureCsrfCookie();
  const body = new FormData();
  body.append("image", file);
  if (filters.category) body.append("category", filters.category);
  if (filters.brand) body.append("brand", filters.brand);
  if (filters.limit != null) body.append("limit", String(filters.limit));

  const xsrf = readCookie("XSRF-TOKEN");
  const res = await fetch(`${env.apiBaseUrl}/ai/visual-search`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...(xsrf ? { "X-XSRF-TOKEN": xsrf } : {}),
    },
    body,
    signal,
  });

  const payload = await res.json().catch(() => undefined);
  if (!res.ok) {
    throw new ApiError(
      (payload as { message?: string })?.message || "Visual search failed",
      res.status,
      payload,
      (payload as { code?: string })?.code,
    );
  }

  return (payload as { data: VisualSearchResponse }).data;
}
