import { env } from "@/config/env";
import { apiClient, type ApiData } from "@/services/api-client";
import type { AnalyticsDashboard } from "@/services/dashboard";

export type AnalyticsJobRun = {
  id: number;
  job_type: string;
  status: string;
  rollup_date?: string | null;
  started_at?: string | null;
  finished_at?: string | null;
  duration_ms?: number | null;
  meta?: Record<string, unknown> | null;
};

export async function fetchDefinitions() {
  return apiClient<ApiData<Record<string, { label: string; source: string; notes: string; formula?: string }>>>({
    path: "/staff/analytics/definitions",
  });
}

export async function fetchDashboard(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AnalyticsDashboard>>({
    path: `/staff/analytics/dashboard${qs ? `?${qs}` : ""}`,
  });
}

export type CampaignAnalyticsRow = {
  campaign_id: number;
  name: string;
  status: string;
  currency_code: string;
  applications_count: number;
  attributed_orders_count: number;
  discount_amount_minor: number;
  attributed_gmv_minor: number;
  metric_quality: Record<string, string>;
};

export type CampaignAnalyticsReport = {
  currency_code: string;
  from: string;
  to: string;
  channel: string;
  campaigns: CampaignAnalyticsRow[];
  totals: {
    currency_code: string;
    campaigns_with_attribution: number;
    applications_count: number;
    attributed_orders_count: number;
    discount_amount_minor: number;
    attributed_gmv_minor: number;
  };
  metric_quality: Record<string, string>;
  anti_double_count?: string[];
  notes?: string[];
};

export async function fetchCampaignAnalytics(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CampaignAnalyticsReport>>({
    path: `/staff/analytics/campaigns${qs ? `?${qs}` : ""}`,
  });
}

export async function fetchRollups(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/analytics/rollups${qs ? `?${qs}` : ""}`,
  });
}

export async function runRollup(date?: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/analytics/rollups/run",
    method: "POST",
    body: date ? { date } : {},
  });
}

export async function fetchAnalyticsJobRuns(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AnalyticsJobRun[]>>({
    path: `/staff/analytics/job-runs${qs ? `?${qs}` : ""}`,
  });
}

export async function downloadAnalyticsCsv(params?: Record<string, string>): Promise<string> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${env.apiBaseUrl}/staff/analytics/export.csv${qs ? `?${qs}` : ""}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "text/csv", "X-Requested-With": "XMLHttpRequest" },
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  return res.text();
}
