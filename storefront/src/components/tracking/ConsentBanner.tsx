"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_CONSENT,
  hasDecidedConsent,
  readTrackingConsent,
  writeTrackingConsent,
  type TrackingConsent,
} from "@/lib/tracking/consent";
import { liveTrackingConsent } from "@/services/live/tracking-api";

export function ConsentBanner({ onChange }: { onChange?: (c: TrackingConsent) => void }) {
  const [consent, setConsent] = useState<TrackingConsent>(DEFAULT_CONSENT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const current = readTrackingConsent();
    setConsent(current);
    setReady(true);
  }, []);

  if (!ready || hasDecidedConsent(consent)) return null;

  const save = (analytics: boolean, advertising: boolean) => {
    const next = writeTrackingConsent({ analytics, advertising });
    setConsent(next);
    onChange?.(next);
    void liveTrackingConsent(analytics, advertising).catch(() => undefined);
  };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 p-4 shadow-sm backdrop-blur"
      role="dialog"
      aria-label="Cookie and measurement preferences"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[length:var(--text-body-md)] text-gray">
          ShopMind uses analytics and optional advertising measurement only with your consent. Cart,
          checkout, and payments never rely on these tags.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded-full border border-border px-3 py-2 text-[length:var(--text-label-md)]"
            onClick={() => save(false, false)}
          >
            Necessary only
          </button>
          <button
            type="button"
            className="rounded-full border border-border px-3 py-2 text-[length:var(--text-label-md)]"
            onClick={() => save(true, false)}
          >
            Analytics
          </button>
          <button
            type="button"
            className="rounded-full bg-[#5634D9] px-3 py-2 text-[length:var(--text-label-md)] font-semibold text-white"
            onClick={() => save(true, true)}
          >
            Accept analytics + ads
          </button>
        </div>
      </div>
    </div>
  );
}
