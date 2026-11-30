import { apiClient, type ApiData } from "@/lib/api-client";

export type FxRateRow = {
  base_currency: string;
  quote_currency: string;
  rate: string | null;
  source?: string | null;
  is_mock?: boolean;
  fresh: boolean;
  effective_at?: string | null;
  expires_at?: string | null;
  fraction_digits?: number;
  fallback_note?: string | null;
};

export type FxSettingsOverview = {
  enabled: boolean;
  settlement_currency: string;
  display_currencies: string[];
  display_only: boolean;
  client_rates_trusted: boolean;
  rounding: string;
  accuracy_status: string;
  provider: string;
  rates: FxRateRow[];
  live_calls_authorized: boolean;
  live_provider_wired: boolean;
  credentials_exposed: boolean;
  payment_currency_unchanged: boolean;
  settlement_locked: boolean;
  refresh_uses: string;
  warning: string;
  note?: string;
  refreshed?: number;
  message?: string;
};

export async function fetchFxSettings() {
  return apiClient<ApiData<FxSettingsOverview>>({ path: "/staff/fx/settings" });
}

export async function refreshFxRates() {
  return apiClient<ApiData<FxSettingsOverview>>({
    path: "/staff/fx/rates/refresh",
    method: "POST",
    body: { provider: "local_mock" },
  });
}
