"use client";

import { useEffect, useState } from "react";
import { registerShopMindServiceWorker } from "@/lib/pwa/register";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * Production SW registration + optional non-intrusive install affordance.
 * No push notifications. Does not alter commerce UI chrome.
 */
export function PwaClient() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    void registerShopMindServiceWorker();

    const onBip = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    return () => window.removeEventListener("beforeinstallprompt", onBip);
  }, []);

  if (!deferred || dismissed) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 sm:justify-end sm:p-4">
      <div className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl border border-border bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
        <p className="text-[length:var(--text-label-md)] text-charcoal">
          Install ShopMind for quicker access
        </p>
        <button
          type="button"
          className="shrink-0 rounded-full bg-[#5634D9] px-3 py-1.5 text-[length:var(--text-label-md)] font-semibold text-white"
          onClick={() => {
            void deferred.prompt().then(() => {
              setDeferred(null);
            });
          }}
        >
          Install
        </button>
        <button
          type="button"
          className="shrink-0 text-[length:var(--text-label-md)] text-outline hover:text-charcoal"
          aria-label="Dismiss install prompt"
          onClick={() => setDismissed(true)}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
