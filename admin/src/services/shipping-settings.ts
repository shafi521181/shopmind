import { apiClient, type ApiData } from "@/services/api-client";

export type ShippingMethodRow = {
  code: string;
  label: string;
  enabled: boolean;
  sort_order: number;
  source: string;
};

export type ShippingZoneRate = {
  id?: number;
  method_code: string;
  amount_minor: number;
  enabled: boolean;
};

export type ShippingZone = {
  id: number;
  code: string;
  name: string;
  match_type: "division" | "district" | "wildcard";
  match_value: string;
  priority: number;
  enabled: boolean;
  rates?: ShippingZoneRate[];
};

export type CourierReadinessProvider = {
  code: string;
  label: string;
  readiness: "MOCKED" | "CONFIGURED" | "AUTHORIZED" | "LIVE_VERIFIED" | string;
  credentials_ready: boolean;
  enabled: boolean;
  sandbox_mode: boolean;
  authorized_for_live_calls: boolean;
  live_verified: boolean;
  webhook_configured?: boolean;
  blockers: string[];
  credential_env_keys?: string[];
  notes?: string[];
};

export type CourierReadinessReport = {
  default_provider: string;
  live_verified_claim: boolean;
  global_live_calls_authorized: boolean;
  providers: CourierReadinessProvider[];
  onboarding?: { steps: string[]; https_required: boolean; real_shipments_disabled_until_authorized: boolean };
  webhook_paths?: Record<string, string>;
  notes?: string[];
};

export type ShippingSettingsOverview = {
  methods: ShippingMethodRow[];
  zones: ShippingZone[];
  config_fallback_active: boolean;
  config_methods: Record<string, unknown>;
  courier_readiness?: CourierReadinessReport;
};

export async function fetchShippingSettings() {
  return apiClient<ApiData<ShippingSettingsOverview>>({ path: "/staff/shipping/settings" });
}

export async function fetchShippingReadiness() {
  return apiClient<ApiData<CourierReadinessReport>>({ path: "/staff/shipping/readiness" });
}

export async function upsertShippingMethod(body: {
  code: string;
  label: string;
  enabled: boolean;
  sort_order?: number;
}) {
  return apiClient<ApiData<ShippingMethodRow>>({
    path: "/staff/shipping/methods",
    method: "PUT",
    body,
  });
}

export async function createShippingZone(body: Record<string, unknown>) {
  return apiClient<ApiData<ShippingZone>>({
    path: "/staff/shipping/zones",
    method: "POST",
    body,
  });
}

export async function updateShippingZone(id: number, body: Record<string, unknown>) {
  return apiClient<ApiData<ShippingZone>>({
    path: `/staff/shipping/zones/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteShippingZone(id: number) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/shipping/zones/${id}`,
    method: "DELETE",
  });
}

export async function syncShippingZoneRates(
  id: number,
  rates: Array<{ method_code: string; amount_minor: number; enabled: boolean }>,
) {
  return apiClient<ApiData<ShippingZone>>({
    path: `/staff/shipping/zones/${id}/rates`,
    method: "PUT",
    body: { rates },
  });
}

export async function previewShippingQuote(body: {
  division: string;
  district?: string;
  method_code?: string;
}) {
  return apiClient<
    ApiData<{
      matched_zone: ShippingZone | null;
      available_methods: Array<{ code: string; label: string; amount_minor: number; source?: string }>;
      quote: Record<string, unknown> | null;
      config_fallback_active: boolean;
    }>
  >({
    path: "/staff/shipping/quote-preview",
    method: "POST",
    body,
  });
}
