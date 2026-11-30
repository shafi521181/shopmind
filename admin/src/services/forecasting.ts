import { apiClient, type ApiData } from "@/services/api-client";

export type DemandForecastRow = {
  id: number;
  product_id: number;
  product_name?: string | null;
  product_slug?: string | null;
  product_variant_id: number;
  variant_sku?: string | null;
  variant_name?: string | null;
  warehouse_id?: number | null;
  warehouse_code?: string | null;
  warehouse_name?: string | null;
  horizon_days: number;
  method: string;
  input_window_days: number;
  input_window_start?: string | null;
  input_window_end?: string | null;
  eligible_units: number;
  selling_days_with_demand: number;
  avg_daily_demand: number;
  estimated_demand: number;
  available_stock: number;
  reserved_stock: number;
  incoming_stock: number;
  coverage_days?: number | null;
  stockout_risk: string;
  suggested_reorder_qty: number;
  lead_time_days: number;
  data_quality: string;
  uncertainty_label: string;
  accuracy_status: string;
  accuracy_mape?: number | null;
  advisory_only: boolean;
  generated_at?: string | null;
};

export type DemandForecastMeta = {
  enabled: boolean;
  method: string;
  horizons: number[];
  input_window_days: number;
  default_lead_time_days: number;
  advisory_only: boolean;
  accuracy_status: string;
  accuracy_note: string;
  eligibility_rules: Record<string, unknown>;
  live_ai: boolean;
  inventory_mutations: boolean;
};

export type ForecastListParams = {
  warehouse_id?: number;
  product_id?: number;
  product_variant_id?: number;
  horizon_days?: number;
  stockout_risk?: string;
  q?: string;
  per_page?: number;
  page?: number;
};

export async function fetchForecastMeta() {
  return apiClient<ApiData<DemandForecastMeta>>({ path: "/staff/ai/forecasts/meta" });
}

export async function listForecasts(params: ForecastListParams = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value != null && value !== "") qs.set(key, String(value));
  });
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiClient<ApiData<DemandForecastRow[]>>({ path: `/staff/ai/forecasts${suffix}` });
}

export async function generateForecasts(body: {
  warehouse_id?: number;
  product_variant_id?: number;
  sync?: boolean;
}) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/ai/forecasts/generate",
    method: "POST",
    body,
  });
}
