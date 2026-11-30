import { apiClient, type ApiData } from "@/services/api-client";

export type AiUsageLog = {
  id: number;
  endpoint?: string;
  provider?: string;
  model?: string | null;
  status?: string;
  latency_ms?: number | null;
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
  error_code?: string | null;
  occurred_at?: string | null;
};

export type AiUsageSummary = {
  total_requests: number;
  successful_requests?: number;
  failed_requests: number;
  provider_request_count?: number;
  avg_latency_ms?: number;
  catalog_latency_ms?: number | null;
  provider_latency_ms?: number | null;
  fallback_count?: number;
  injection_flagged_count?: number;
  prompt_tokens_total: number;
  completion_tokens_total: number;
  estimated_cost_minor?: number | null;
  rate_limit_events?: number | null;
  session_count?: number;
  message_count?: number;
  open_incidents?: number;
  by_endpoint?: Array<{ endpoint: string; total: number; failed: number; avg_latency_ms: number }>;
  unavailable?: Record<string, string | null>;
  note?: string;
};

export type AiFeatureFlags = {
  assistant_enabled: boolean;
  semantic_search_enabled: boolean;
  recommendations_enabled: boolean;
  review_summary_enabled: boolean;
  catalog_ai_enabled: boolean;
};

export type AiReadinessState = "MOCKED" | "CONFIGURED" | "AUTHORIZED" | "LIVE_VERIFIED" | string;

export type AiFeatureReadiness = {
  code: string;
  label: string;
  kind?: string;
  readiness: AiReadinessState;
  live_verified?: boolean;
  notes?: string[];
};

export type AiReadinessReport = {
  default_provider: string;
  live_calls_authorized: boolean;
  live_verified_claim: boolean;
  openai: {
    readiness: AiReadinessState;
    credentials_ready: boolean;
    live_verified: boolean;
    model?: string;
    blockers?: string[];
  };
  features: AiFeatureReadiness[];
  notes?: string[];
};

export type AiConfigStatus = {
  default_provider: string;
  live_calls_authorized?: boolean;
  live_verified_claim?: boolean;
  readiness?: AiReadinessReport;
  mode_label?: string | null;
  confidence_is_calibrated?: boolean;
  openai: {
    enabled: boolean;
    readiness?: AiReadinessState;
    live_verified?: boolean;
    model?: string | null;
    base_url?: string | null;
    api_key_configured: boolean;
    organization_configured: boolean;
  };
  meilisearch: {
    enabled: boolean;
    host?: string | null;
    index?: string | null;
    key_configured: boolean;
  };
  limits?: Record<string, unknown>;
  settings_authority?: Record<string, "environment" | "database" | "read-only" | string>;
  read_only?: {
    output_token_limit?: number;
    request_timeout_seconds?: number;
    session_token_budget?: number;
    rate_limit_per_minute?: number;
    catalog_result_limit?: number;
  };
  features?: AiFeatureFlags;
  note?: string;
};

export type AiSession = {
  id: number;
  session_token?: string;
  status?: string;
  locale?: string;
  escalated_to_ticket_id?: number | null;
  created_at?: string;
  messages?: Array<{ id: number; role?: string; content?: string; created_at?: string }>;
};

export type AiSuggestion = {
  id: number;
  status?: string;
  suggested_body?: string;
  body?: string;
  conversation_id?: number;
  created_at?: string;
};

export type AiCatalogDraft = {
  id: number;
  name: string;
  slug: string;
  status: string;
  ai_content_status?: string | null;
  ai_description_draft?: string | null;
  ai_seo_draft?: string | null;
  updated_at?: string;
};

export type AiEvaluationRun = {
  id: number;
  run_ref?: string;
  dataset_key?: string;
  status?: string;
  total_cases?: number;
  passed_cases?: number;
  grounding_pass_rate?: number;
  retrieval_hit_rate?: number;
  summary?: Record<string, unknown> | null;
  created_at?: string;
};

export type AiSearchIntentRow = {
  id: number;
  raw_query?: string | null;
  locale?: string | null;
  extracted?: Record<string, unknown> | null;
  mapped_filters?: Record<string, unknown> | null;
  source?: string | null;
  created_at?: string;
};

export type AiIncidentRow = {
  id: number;
  incident_ref: string;
  ai_usage_log_id?: number | null;
  ai_session_id?: number | null;
  severity: string;
  category: string;
  status: string;
  summary: string;
  resolution_note?: string | null;
  resolved_at?: string | null;
  created_at?: string;
};

export async function fetchAiUsage(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiUsageLog[]>>({ path: `/staff/ai/usage${qs ? `?${qs}` : ""}` });
}

export async function fetchAiUsageSummary() {
  return apiClient<ApiData<AiUsageSummary>>({ path: "/staff/ai/usage/summary" });
}

export async function fetchAiConfig() {
  return apiClient<ApiData<AiConfigStatus>>({ path: "/staff/ai/config" });
}

export async function updateAiConfig(body: Record<string, unknown>) {
  return apiClient<ApiData<{ features: AiFeatureFlags }>>({
    path: "/staff/ai/config",
    method: "PATCH",
    body,
  });
}

export async function listAiEvaluations(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiEvaluationRun[]>>({
    path: `/staff/ai/evaluations${qs ? `?${qs}` : ""}`,
  });
}

export async function runAiEvaluation(body?: Record<string, unknown>) {
  return apiClient<ApiData<AiEvaluationRun>>({
    path: "/staff/ai/evaluations",
    method: "POST",
    body: body ?? {},
  });
}

export async function listAiSessions(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiSession[]>>({
    path: `/staff/ai/sessions${qs ? `?${qs}` : ""}`,
  });
}

export async function getAiSession(id: number | string) {
  return apiClient<ApiData<AiSession>>({ path: `/staff/ai/sessions/${id}` });
}

export async function listAiApprovals(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiSuggestion[]>>({
    path: `/staff/ai/approvals${qs ? `?${qs}` : ""}`,
  });
}

export async function listAiCatalogDrafts(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiCatalogDraft[]>>({
    path: `/staff/ai/catalog-drafts${qs ? `?${qs}` : ""}`,
  });
}

export async function listAiSearchIntents(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiSearchIntentRow[]>>({
    path: `/staff/ai/search-intents${qs ? `?${qs}` : ""}`,
  });
}

export async function listAiIncidents(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<AiIncidentRow[]>>({
    path: `/staff/ai/incidents${qs ? `?${qs}` : ""}`,
  });
}

export async function resolveAiIncident(
  id: number | string,
  body: { status: "acknowledged" | "resolved" | "dismissed"; resolution_note?: string },
) {
  return apiClient<ApiData<AiIncidentRow>>({
    path: `/staff/ai/incidents/${id}`,
    method: "POST",
    body,
  });
}

export async function fetchRecommendationConfig() {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/ai/recommendations/config",
  });
}

export async function approveAiSuggestion(id: number | string, editedBody?: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/ai-suggestions/${id}/approve`,
    method: "POST",
    body: { edited_body: editedBody },
  });
}

export async function rejectAiSuggestion(id: number | string, note?: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/ai-suggestions/${id}/reject`,
    method: "POST",
    body: { note },
  });
}
