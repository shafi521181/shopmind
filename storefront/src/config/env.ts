const required = (value: string | undefined, name: string): string => {
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
};

function deriveApiOrigin(apiBaseUrl: string): string {
  try {
    const url = new URL(apiBaseUrl);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "http://127.0.0.1:8001";
  }
}

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8001/api/v1";

export const env = {
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "ShopMind AI",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://127.0.0.1:3000",
  apiBaseUrl,
  apiOrigin:
    process.env.NEXT_PUBLIC_API_ORIGIN ?? deriveApiOrigin(apiBaseUrl),
  /**
   * fixture — local adapters only (dev/test)
   * live — Laravel APIs only (empty/fail when API down)
   * hybrid — try live, fall back to fixtures on failure (non-production only)
   *
   * Production builds force live via `integrationMode()` in lib/integration-mode.ts.
   */
  integrationMode: (process.env.NEXT_PUBLIC_INTEGRATION_MODE ??
    (process.env.NODE_ENV === "production" ? "live" : "hybrid")) as
    | "fixture"
    | "live"
    | "hybrid",
} as const;

export function assertPublicEnv(): void {
  required(env.apiBaseUrl, "NEXT_PUBLIC_API_BASE_URL");
}
