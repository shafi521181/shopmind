import { env } from "@/config/env";

export type IntegrationMode = "fixture" | "live" | "hybrid";

/** Production builds never silently substitute commerce fixtures. */
export function isProductionBuild(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Effective integration mode.
 * Production always resolves to `live` (ignores hybrid/fixture) so API failures
 * surface as errors instead of fixture commerce data.
 */
export function integrationMode(): IntegrationMode {
  if (isProductionBuild()) return "live";
  return env.integrationMode;
}

export function checkoutFixturesEnabled(): boolean {
  if (isProductionBuild()) return false;
  return shouldUseFixtures(process.env.NEXT_PUBLIC_USE_CHECKOUT_FIXTURES);
}

/**
 * Whether deterministic local fixtures may be used for a domain.
 * Production: always false (even if NEXT_PUBLIC_USE_*_FIXTURES=true).
 * Tests may pass `explicit: true` to use fixtures under vitest.
 */
export function shouldUseFixtures(flagValue: string | undefined, explicit?: boolean): boolean {
  if (typeof explicit === "boolean") return explicit;
  if (isProductionBuild()) return false;
  if (integrationMode() === "live") return false;
  if (integrationMode() === "fixture") return true;
  // hybrid (local/dev only): honor explicit NEXT_PUBLIC_USE_* flags; default true
  if (flagValue === "false" || flagValue === "0") return false;
  if (flagValue === "true" || flagValue === "1") return true;
  return process.env.NODE_ENV !== "production";
}

/**
 * Try live API, optionally fall back to fixtures.
 * Production and live mode never use fixtures (preferFixtures ignored).
 * Local hybrid/fixture: preferFixtures or fixture mode uses adapters; otherwise live only (fail closed).
 */
export async function withLiveFallback<T>(
  live: () => Promise<T>,
  fallback: () => Promise<T> | T,
  options?: { preferFixtures?: boolean },
): Promise<{ value: T; source: "api" | "fixture" }> {
  const preferFixtures = Boolean(options?.preferFixtures);

  // Production / live: authoritative API only — never silent fixture substitution.
  if (isProductionBuild() || integrationMode() === "live") {
    return { value: await live(), source: "api" };
  }

  if (preferFixtures || integrationMode() === "fixture") {
    return { value: await fallback(), source: "fixture" };
  }

  // hybrid without preferFixtures → live only, fail closed
  return { value: await live(), source: "api" };
}
