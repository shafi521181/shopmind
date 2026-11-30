import { apiClient, type ApiData } from "@/services/api-client";

export type AnalyticsDashboard = {
  timezone: string;
  from: string;
  to: string;
  channel: string;
  metrics: Record<string, number>;
  comparison?: {
    from: string;
    to: string;
    metrics: Record<string, number>;
  } | null;
  definitions: Record<string, { label: string; source: string; notes: string; formula?: string } | null>;
  product_performance: Array<{
    product_variant_id: number;
    sku?: string | null;
    product_name?: string | null;
    category_name?: string | null;
    units: number;
    gmv: number;
  }>;
  category_performance?: Array<{
    category_id: number | null;
    category_name: string;
    units: number;
    gmv: number;
  }>;
  daily_series?: Array<{
    day: string;
    orders_count: number;
    gmv_minor: number;
  }>;
  anti_double_count: string[];
  limitations: string[];
};

export type OrderRow = {
  id: number;
  order_number: string;
  status: string;
  payment_status: string;
  channel: string;
  total_amount_minor: number;
  currency_code: string;
  placed_at: string;
};

export async function fetchAnalyticsDashboard(params?: {
  from?: string;
  to?: string;
  channel?: string;
  compare_from?: string;
  compare_to?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.from) qs.set("from", params.from);
  if (params?.to) qs.set("to", params.to);
  if (params?.channel) qs.set("channel", params.channel);
  if (params?.compare_from) qs.set("compare_from", params.compare_from);
  if (params?.compare_to) qs.set("compare_to", params.compare_to);
  const suffix = qs.toString() ? `?${qs}` : "";
  return apiClient<ApiData<AnalyticsDashboard>>({
    path: `/staff/analytics/dashboard${suffix}`,
  });
}

export async function fetchRecentOrders(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<OrderRow[] | { data: OrderRow[] }>>({
    path: `/staff/orders${qs ? `?${qs}` : ""}`,
  });
}

export async function fetchInventoryAlerts() {
  return apiClient<ApiData<unknown>>({
    path: "/staff/inventory/alerts?status=open",
  });
}

export async function fetchSupportTickets() {
  return apiClient<ApiData<unknown>>({ path: "/staff/tickets" });
}

export async function fetchPendingApprovals() {
  return apiClient<ApiData<unknown[]>>({
    path: "/staff/finance/approvals?status=pending",
  });
}

export async function fetchAiUsage() {
  return apiClient<ApiData<unknown>>({ path: "/staff/ai/usage?per_page=20" });
}

export async function fetchReceivablesSummary() {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/finance/reports/receivables",
  });
}
