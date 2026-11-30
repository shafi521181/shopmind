import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { canRegisterServiceWorker, registerShopMindServiceWorker } from "./register";

describe("PWA-1 service worker registration", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("blocks registration outside production or insecure contexts", () => {
    expect(
      canRegisterServiceWorker({
        nodeEnv: "development",
        isSecureContext: true,
        hasServiceWorker: true,
      }),
    ).toEqual({ allowed: false, reason: "non_production" });

    expect(
      canRegisterServiceWorker({
        nodeEnv: "production",
        isSecureContext: false,
        hasServiceWorker: true,
      }),
    ).toEqual({ allowed: false, reason: "insecure" });

    expect(
      canRegisterServiceWorker({
        nodeEnv: "production",
        isSecureContext: true,
        hasServiceWorker: false,
      }),
    ).toEqual({ allowed: false, reason: "unsupported" });
  });

  it("registers /sw.js in production secure contexts", async () => {
    process.env.NODE_ENV = "production";
    const register = vi.fn().mockResolvedValue({
      addEventListener: vi.fn(),
    });
    vi.stubGlobal("window", {
      isSecureContext: true,
      location: { reload: vi.fn() },
    });
    vi.stubGlobal("navigator", {
      serviceWorker: {
        register,
        addEventListener: vi.fn(),
        controller: null,
      },
    });

    const result = await registerShopMindServiceWorker();
    expect(result.ok).toBe(true);
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/" });
  });

  it("skips registration in development", async () => {
    process.env.NODE_ENV = "development";
    const register = vi.fn();
    vi.stubGlobal("window", { isSecureContext: true });
    vi.stubGlobal("navigator", { serviceWorker: { register } });

    const result = await registerShopMindServiceWorker();
    expect(result).toEqual({ ok: false, reason: "non_production" });
    expect(register).not.toHaveBeenCalled();
  });
});
