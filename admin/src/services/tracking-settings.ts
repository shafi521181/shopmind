import { apiClient, type ApiData } from "@/services/api-client";

export type TrackingReadinessState = "MOCKED" | "CONFIGURED" | "AUTHORIZED" | "LIVE_VERIFIED" | string;

export type TrackingChannelStatus = {
  code: "ga4" | "meta";
  label: string;
  enabled: boolean;
  credentials_ready: boolean;
  readiness: TrackingReadinessState;
  state?: TrackingReadinessState;
  live_verified?: boolean;
  measurement_id_configured?: boolean;
  api_secret_configured?: boolean;
  pixel_id_configured?: boolean;
  access_token_configured?: boolean;
};

export type TrackingEventCoverage = {
  event: string;
  ga4: string;
  meta: string;
  status: string;
  surface?: string;
};

export type TrackingSettingsOverview = {
  transport: string;
  transport_is_mock: boolean;
  effective_transport?: string;
  live_calls_authorized?: boolean;
  live_verified?: boolean;
  live_verified_claim?: boolean;
  accuracy_status?: string;
  readiness_state?: TrackingReadinessState;
  secrets_note: string;
  credential_env_names: string[];
  live_verification_steps: string[];
  channels: TrackingChannelStatus[];
  purchase_rules: { cod: string; online: string };
  event_coverage?: TrackingEventCoverage[];
  blockers?: string[];
};

export async function fetchTrackingSettings() {
  return apiClient<ApiData<TrackingSettingsOverview>>({ path: "/staff/tracking/settings" });
}

export async function updateTrackingSettings(body: { ga4?: boolean; meta?: boolean }) {
  return apiClient<ApiData<TrackingSettingsOverview>>({
    path: "/staff/tracking/settings",
    method: "PUT",
    body,
  });
}
