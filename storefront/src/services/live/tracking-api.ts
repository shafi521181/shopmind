import { apiClient, type ApiData } from "@/lib/api-client";

export type PublicTrackingConfig = {
  transport_is_mock: boolean;
  ga4: { enabled: boolean; measurement_id: string | null };
  meta: { enabled: boolean; pixel_id: string | null };
};

export async function liveTrackingConfig() {
  return apiClient<ApiData<PublicTrackingConfig>>({
    path: "/tracking/config",
    cache: "no-store",
  });
}

export async function liveTrackingConsent(analytics: boolean, advertising: boolean) {
  return apiClient<ApiData<{ analytics: boolean; advertising: boolean; persisted_for_user: boolean }>>({
    path: "/tracking/consent",
    method: "POST",
    csrf: true,
    body: { analytics, advertising },
    cache: "no-store",
  });
}

export async function liveTrackingBrowserEvent(body: Record<string, unknown>) {
  return apiClient<ApiData<{
    event_id: string;
    browser: { ga4: { name: string; params: Record<string, unknown> }; meta: { event_name: string; event_id: string } };
    server_ack: Record<string, { status: string; event_id: string; skip_reason?: string | null }>;
  }>>({
    path: "/tracking/events",
    method: "POST",
    csrf: true,
    body,
    cache: "no-store",
  });
}
