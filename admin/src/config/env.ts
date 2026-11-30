const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8001/api/v1";

function deriveOrigin(base: string): string {
  try {
    const url = new URL(base);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "http://127.0.0.1:8001";
  }
}

export const env = {
  appName: import.meta.env.VITE_APP_NAME ?? "ShopMind AI Admin",
  appUrl: import.meta.env.VITE_APP_URL ?? "http://127.0.0.1:5174",
  storefrontUrl: import.meta.env.VITE_STOREFRONT_URL ?? "http://127.0.0.1:3000",
  apiBaseUrl,
  apiOrigin: import.meta.env.VITE_API_ORIGIN ?? deriveOrigin(apiBaseUrl),
  /** Explicitly mark non-production admin sessions for UI banners. */
  isDevelopment:
    import.meta.env.DEV ||
    import.meta.env.VITE_APP_ENV === "development" ||
    /127\.0\.0\.1|localhost/.test(
      import.meta.env.VITE_APP_URL ?? "http://127.0.0.1:5174",
    ),
} as const;
