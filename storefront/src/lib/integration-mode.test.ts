import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkoutFixturesEnabled,
  integrationMode,
  isProductionBuild,
  shouldUseFixtures,
  withLiveFallback,
} from "./integration-mode";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("SF-HARDEN-1 integration mode", () => {
  it("never enables fixtures in production builds", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_INTEGRATION_MODE", "hybrid");
    vi.stubEnv("NEXT_PUBLIC_USE_CATALOG_FIXTURES", "true");
    vi.stubEnv("NEXT_PUBLIC_USE_CHECKOUT_FIXTURES", "true");

    expect(isProductionBuild()).toBe(true);
    expect(integrationMode()).toBe("live");
    expect(shouldUseFixtures(process.env.NEXT_PUBLIC_USE_CATALOG_FIXTURES)).toBe(false);
    expect(checkoutFixturesEnabled()).toBe(false);
  });

  it("allows explicit test fixtures even when production-like flags exist", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(shouldUseFixtures("false", true)).toBe(true);
    expect(shouldUseFixtures("true", false)).toBe(false);
  });

  it("does not fall back to fixtures when preferFixtures is false", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_INTEGRATION_MODE", "hybrid");

    await expect(
      withLiveFallback(
        async () => {
          throw new Error("api_down");
        },
        async () => "fixture-value",
        { preferFixtures: false },
      ),
    ).rejects.toThrow("api_down");
  });

  it("falls back to fixtures in hybrid only when preferFixtures is true", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_INTEGRATION_MODE", "hybrid");

    const result = await withLiveFallback(
      async () => {
        throw new Error("api_down");
      },
      async () => "fixture-value",
      { preferFixtures: true },
    );
    expect(result).toEqual({ value: "fixture-value", source: "fixture" });
  });

  it("ignores preferFixtures in production and never returns fixture values", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_INTEGRATION_MODE", "hybrid");

    await expect(
      withLiveFallback(
        async () => {
          throw new Error("api_down");
        },
        async () => "fixture-value",
        { preferFixtures: true },
      ),
    ).rejects.toThrow("api_down");
  });
});
