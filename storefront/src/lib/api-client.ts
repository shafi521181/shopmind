import { env } from "@/config/env";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly payload?: unknown,
    public readonly code?: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiData<T> = { data: T; meta?: Record<string, unknown> };

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : null;
}

export async function ensureCsrfCookie(): Promise<void> {
  await fetch(`${env.apiOrigin}/sanctum/csrf-cookie`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
}

const CART_TOKEN_KEY = "shopmind.cart_token";

export function getCartToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(CART_TOKEN_KEY);
}

export function setCartToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (!token) {
    window.localStorage.removeItem(CART_TOKEN_KEY);
    return;
  }
  window.localStorage.setItem(CART_TOKEN_KEY, token);
}

type ApiClientOptions = {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  /** Include X-Cart-Token for commerce mutations */
  withCartToken?: boolean;
  /** Ensure Sanctum CSRF before mutating */
  csrf?: boolean;
  timeoutMs?: number;
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
};

export async function apiClient<T>({
  path,
  method = "GET",
  body,
  headers,
  signal,
  withCartToken = false,
  csrf = false,
  timeoutMs = 15000,
  cache,
  next,
}: ApiClientOptions): Promise<T> {
  if (csrf || method !== "GET") {
    try {
      await ensureCsrfCookie();
    } catch {
      // CSRF bootstrap may fail offline — request will surface auth errors.
    }
  }

  const xsrf = readCookie("XSRF-TOKEN");
  const cartToken = withCartToken ? getCartToken() : null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(`${env.apiBaseUrl}${path}`, {
      method,
      credentials: "include",
      headers: {
        Accept: "application/json",
        "X-Requested-With": "XMLHttpRequest",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(xsrf ? { "X-XSRF-TOKEN": xsrf } : {}),
        ...(cartToken ? { "X-Cart-Token": cartToken } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      ...(cache ? { cache } : {}),
      ...(next ? { next } : {}),
    });

    const headerToken = response.headers.get("X-Cart-Token");
    if (headerToken) setCartToken(headerToken);

    const payload = await response.json().catch(() => undefined);

    if (
      payload &&
      typeof payload === "object" &&
      "data" in payload &&
      payload.data &&
      typeof payload.data === "object" &&
      "cart_token" in (payload.data as object)
    ) {
      const token = (payload.data as { cart_token?: string }).cart_token;
      if (token) setCartToken(token);
    }

    if (!response.ok) {
      const p = payload as { message?: string; code?: string } | undefined;
      const retryHeader = response.headers.get("Retry-After");
      const retryAfterSeconds =
        retryHeader && /^\d+$/.test(retryHeader.trim()) ? Number(retryHeader) : undefined;
      throw new ApiError(
        p?.message ?? (response.status === 401 ? "Session expired. Please sign in again." : "Request failed"),
        response.status,
        payload,
        p?.code,
        retryAfterSeconds,
      );
    }

    return payload as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError("Request timed out. Please retry.", 408, { code: "timeout" }, "timeout");
    }
    throw new ApiError(
      err instanceof Error ? err.message : "Network unavailable",
      0,
      { code: "network" },
      "network",
    );
  } finally {
    clearTimeout(timer);
  }
}
