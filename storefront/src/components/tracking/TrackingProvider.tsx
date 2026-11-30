"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ConsentBanner } from "./ConsentBanner";
import { readTrackingConsent, type TrackingConsent } from "@/lib/tracking/consent";
import { ensureGa4, ensureMetaPixel, trackCatalogEvent, type TrackingItem } from "@/lib/tracking/browser";
import { liveTrackingConfig, type PublicTrackingConfig } from "@/services/live/tracking-api";

type TrackingContextValue = {
  consent: TrackingConsent;
  config: PublicTrackingConfig | null;
  track: (
    eventName: "view_item" | "view_item_list" | "select_item" | "add_to_cart" | "begin_checkout",
    input: {
      items: TrackingItem[];
      currency?: string;
      value?: number;
      item_list_id?: string;
      item_list_name?: string;
      event_id?: string;
    },
  ) => Promise<string | null>;
};

const TrackingContext = createContext<TrackingContextValue | null>(null);

export function TrackingProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<TrackingConsent>(() => readTrackingConsent());
  const [config, setConfig] = useState<PublicTrackingConfig | null>(null);

  useEffect(() => {
    void liveTrackingConfig()
      .then((res) => setConfig(res.data))
      .catch(() => setConfig(null));
  }, []);

  useEffect(() => {
    if (!config) return;
    if (consent.analytics && config.ga4.enabled) ensureGa4(config.ga4.measurement_id);
    if (consent.advertising && config.meta.enabled) ensureMetaPixel(config.meta.pixel_id);
  }, [consent, config]);

  const value = useMemo<TrackingContextValue>(
    () => ({
      consent,
      config,
      track: (eventName, input) =>
        trackCatalogEvent(eventName, consent, input, {
          ga4MeasurementId: config?.ga4.measurement_id,
          metaPixelId: config?.meta.pixel_id,
        }),
    }),
    [consent, config],
  );

  return (
    <TrackingContext.Provider value={value}>
      {children}
      <ConsentBanner onChange={setConsent} />
    </TrackingContext.Provider>
  );
}

export function useTracking(): TrackingContextValue {
  const ctx = useContext(TrackingContext);
  if (!ctx) {
    return {
      consent: readTrackingConsent(),
      config: null,
      track: async () => null,
    };
  }
  return ctx;
}
