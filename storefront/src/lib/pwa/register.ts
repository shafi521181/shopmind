export type ServiceWorkerRegistrationResult =
  | { ok: true; registration: ServiceWorkerRegistration }
  | { ok: false; reason: "unsupported" | "non_production" | "insecure" | "failed"; error?: unknown };

export function canRegisterServiceWorker(env: {
  nodeEnv: string | undefined;
  isSecureContext: boolean;
  hasServiceWorker: boolean;
}): { allowed: boolean; reason?: ServiceWorkerRegistrationResult["reason"] } {
  if (env.nodeEnv !== "production") {
    return { allowed: false, reason: "non_production" };
  }
  if (!env.hasServiceWorker) {
    return { allowed: false, reason: "unsupported" };
  }
  if (!env.isSecureContext) {
    return { allowed: false, reason: "insecure" };
  }
  return { allowed: true };
}

/**
 * Production-only registration with updateFound → waiting worker activate,
 * then a single controlled reload so clients are not left on incompatible assets.
 */
export async function registerShopMindServiceWorker(
  swUrl = "/sw.js",
): Promise<ServiceWorkerRegistrationResult> {
  const gate = canRegisterServiceWorker({
    nodeEnv: process.env.NODE_ENV,
    isSecureContext: typeof window !== "undefined" && window.isSecureContext,
    hasServiceWorker: typeof navigator !== "undefined" && "serviceWorker" in navigator,
  });

  if (!gate.allowed) {
    return { ok: false, reason: gate.reason ?? "unsupported" };
  }

  try {
    const registration = await navigator.serviceWorker.register(swUrl, { scope: "/" });

    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          worker.postMessage({ type: "SKIP_WAITING" });
        }
      });
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });

    return { ok: true, registration };
  } catch (error) {
    return { ok: false, reason: "failed", error };
  }
}
