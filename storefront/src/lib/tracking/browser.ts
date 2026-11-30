import type { TrackingConsent } from "./consent";
import { liveTrackingBrowserEvent } from "@/services/live/tracking-api";

export type TrackingItem = {
  item_id: string;
  item_name?: string;
  quantity?: number;
  price?: number;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export function ensureGa4(measurementId: string | null | undefined): void {
  if (typeof window === "undefined" || !measurementId) return;
  if (typeof window.gtag === "function") return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { send_page_view: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

export function ensureMetaPixel(pixelId: string | null | undefined): void {
  if (typeof window === "undefined" || !pixelId) return;
  if (typeof window.fbq === "function") return;
  const fbq: ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue?: unknown[]; loaded?: boolean; version?: string } = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else (fbq.queue = fbq.queue || []).push(args);
  };
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = "2.0";
  window.fbq = fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  window.fbq("init", pixelId);
}

export async function trackCatalogEvent(
  eventName: "view_item" | "view_item_list" | "select_item" | "add_to_cart" | "begin_checkout",
  consent: TrackingConsent,
  input: {
    items: TrackingItem[];
    currency?: string;
    value?: number;
    item_list_id?: string;
    item_list_name?: string;
    event_id?: string;
  },
  config?: { ga4MeasurementId?: string | null; metaPixelId?: string | null },
): Promise<string | null> {
  if (!consent.analytics && !consent.advertising) return null;

  try {
    const res = await liveTrackingBrowserEvent({
      event_name: eventName,
      analytics_consent: consent.analytics,
      advertising_consent: consent.advertising,
      currency: input.currency ?? "BDT",
      value: input.value,
      item_list_id: input.item_list_id,
      item_list_name: input.item_list_name,
      event_id: input.event_id,
      items: input.items,
    });

    const eventId = res.data.event_id;
    const ga4 = res.data.browser.ga4;
    const meta = res.data.browser.meta;

    if (consent.analytics && config?.ga4MeasurementId) {
      ensureGa4(config.ga4MeasurementId);
      window.gtag?.("event", ga4.name, { ...ga4.params, event_id: eventId });
    }

    if (consent.advertising && config?.metaPixelId) {
      ensureMetaPixel(config.metaPixelId);
      window.fbq?.("track", meta.event_name, meta.custom_data ?? {}, { eventID: eventId });
    }

    return eventId;
  } catch {
    return null;
  }
}
