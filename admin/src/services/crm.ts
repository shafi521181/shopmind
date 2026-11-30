import { apiClient, type ApiData } from "@/services/api-client";

export type CrmCustomer = {
  created_at?: string;
  updated_at?: string;
  id: number;
  name?: string | null;
  email: string;
  status?: string;
  profile?: {
    display_name?: string | null;
    lifecycle_stage?: string | null;
    locale?: string | null;
    tags?: string[];
  } | null;
};

export type CrmSegment = {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  is_dynamic?: boolean;
  rules?: unknown;
  member_count?: number;
};

export type SupportTicket = {
  id: number;
  subject: string;
  status: string;
  priority?: string;
  channel?: string;
  category?: string | null;
  user_id?: number | null;
  assigned_to?: number | null;
  assignee?: { id: number; name?: string; email?: string } | null;
  messages?: Array<{
    id: number;
    body: string;
    author_type?: string;
    is_internal?: boolean;
    created_at?: string;
  }>;
  created_at?: string;
};

export type CrmConversation = {
  id: number;
  status?: string;
  channel?: string;
  ai_mode?: string;
  user_id?: number | null;
  assigned_to?: number | null;
  user?: { id: number; name?: string; email?: string } | null;
  assignee?: { id: number; name?: string; email?: string } | null;
  messages?: Array<{
    id: number;
    body: string;
    direction?: string;
    author_type?: string;
    created_at?: string;
  }>;
  ai_suggestions?: Array<{
    id: number;
    status?: string;
    suggested_body?: string;
    body?: string;
  }>;
  audit_logs?: Array<{
    id?: number;
    action?: string;
    note?: string | null;
    created_at?: string;
  }>;
};

export type ConsentRecord = {
  purpose: string;
  status: string;
  source?: string | null;
  policy_version?: string | null;
  recorded_at?: string | null;
};

export async function listCustomers(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CrmCustomer[]>>({
    path: `/staff/crm/customers${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function customersSummary(options?: { signal?: AbortSignal }) {
  return apiClient<
    ApiData<{ total: number; active: number; vip: number; lead: number }>
  >({
    path: "/staff/crm/customers/summary",
    signal: options?.signal,
  });
}

export async function getCustomer360(userId: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/crm/customers/${userId}/360`,
  });
}

export async function updateCustomerProfile(userId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/crm/customers/${userId}/profile`,
    method: "PATCH",
    body,
  });
}

export async function setLifecycle(userId: number | string, lifecycleStage: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/crm/customers/${userId}/lifecycle`,
    method: "POST",
    body: { lifecycle_stage: lifecycleStage },
  });
}

export async function getConsents(userId: number | string) {
  return apiClient<ApiData<ConsentRecord[] | Record<string, unknown>>>({
    path: `/staff/crm/customers/${userId}/consents`,
  });
}

export async function recordConsent(userId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<ConsentRecord>>({
    path: `/staff/crm/customers/${userId}/consents`,
    method: "POST",
    body,
  });
}

export async function exportCustomers(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CrmCustomer[]>>({
    path: `/staff/crm/customers/export${qs ? `?${qs}` : ""}`,
  });
}

export async function setCustomerStatus(
  userId: number | string,
  status: "active" | "suspended",
  reason?: string,
) {
  return apiClient<ApiData<{ id: number; status: string }>>({
    path: `/staff/crm/customers/${userId}/status`,
    method: "POST",
    body: { status, reason },
  });
}

export async function addCustomerNote(
  userId: number | string,
  note: string,
  isPinned = false,
) {
  return apiClient<ApiData<{ id: number; note: string; is_pinned: boolean; created_at?: string }>>({
    path: `/staff/crm/customers/${userId}/notes`,
    method: "POST",
    body: { note, is_pinned: isPinned },
  });
}

export async function createCustomerAddress(userId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/crm/customers/${userId}/addresses`,
    method: "POST",
    body,
  });
}

export async function updateCustomerAddress(
  userId: number | string,
  addressId: number | string,
  body: Record<string, unknown>,
) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/crm/customers/${userId}/addresses/${addressId}`,
    method: "PATCH",
    body,
  });
}

export async function deleteCustomerAddress(userId: number | string, addressId: number | string) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/crm/customers/${userId}/addresses/${addressId}`,
    method: "DELETE",
  });
}

export async function listSegments() {
  return apiClient<ApiData<CrmSegment[]>>({ path: "/staff/crm/segments" });
}

export async function createSegment(body: Record<string, unknown>) {
  return apiClient<ApiData<CrmSegment>>({
    path: "/staff/crm/segments",
    method: "POST",
    body,
  });
}

export async function evaluateSegment(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/crm/segments/${id}/evaluate`,
    method: "POST",
    body: {},
  });
}

export async function addSegmentMember(id: number | string, userId: number) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/crm/segments/${id}/members`,
    method: "POST",
    body: { user_id: userId },
  });
}

export type CrmEmailCampaign = {
  id: number;
  name: string;
  subject: string;
  body_text?: string;
  status: string;
  customer_segment_id?: number | null;
  queued_count?: number;
  sent_count?: number;
  failed_count?: number;
  suppressed_count?: number;
  scheduled_at?: string | null;
  segment?: { id: number; name?: string; code?: string | null } | null;
};

export type CrmCampaignReadiness = {
  campaign_id: number;
  status: string;
  can_activate?: boolean;
  audience?: {
    eligible_count: number;
    excluded_count: number;
    exclusions: Record<string, number>;
    transport_mode?: string;
    consent_purpose?: string;
  };
  delivery?: {
    counts: Record<string, number>;
    transport_mode?: string;
    metric_quality?: Record<string, string>;
  };
};

export async function listCrmCampaigns() {
  return apiClient<ApiData<CrmEmailCampaign[]>>({ path: "/staff/crm/campaigns" });
}

export async function createCrmCampaign(body: Record<string, unknown>) {
  return apiClient<ApiData<CrmEmailCampaign>>({
    path: "/staff/crm/campaigns",
    method: "POST",
    body,
  });
}

export async function getCrmCampaignReadiness(id: number | string) {
  return apiClient<ApiData<CrmCampaignReadiness>>({
    path: `/staff/crm/campaigns/${id}/readiness`,
  });
}

export type CrmChannelReadinessState = "MOCKED" | "CONFIGURED" | "AUTHORIZED" | "LIVE_VERIFIED" | string;

export type CrmChannelReadinessRow = {
  code: string;
  label: string;
  readiness: CrmChannelReadinessState;
  available: boolean;
  credentials_ready?: boolean;
  live_verified?: boolean;
  restriction?: string | null;
  provider_status?: string;
};

export type CrmChannelReadinessReport = {
  live_verified_claim: boolean;
  accuracy_status: string;
  mock_transport: boolean;
  live_sends_authorized: boolean;
  live_auto_replies_authorized: boolean;
  secrets_note?: string;
  channels: CrmChannelReadinessRow[];
  blockers?: string[];
  onboarding_checklist?: string[];
};

export async function fetchCrmChannelReadiness() {
  return apiClient<ApiData<CrmChannelReadinessReport>>({
    path: "/staff/crm/channels/readiness",
  });
}

export async function activateCrmCampaign(id: number | string) {
  return apiClient<ApiData<CrmEmailCampaign>>({
    path: `/staff/crm/campaigns/${id}/activate`,
    method: "POST",
    body: {},
  });
}

export async function pauseCrmCampaign(id: number | string) {
  return apiClient<ApiData<CrmEmailCampaign>>({
    path: `/staff/crm/campaigns/${id}/pause`,
    method: "POST",
    body: {},
  });
}

export async function listTickets(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<SupportTicket[]>>({
    path: `/staff/tickets${qs ? `?${qs}` : ""}`,
  });
}

export async function getTicket(id: number | string) {
  return apiClient<ApiData<SupportTicket>>({ path: `/staff/tickets/${id}` });
}

export async function replyTicket(id: number | string, body: string, isInternal?: boolean) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/tickets/${id}/messages`,
    method: "POST",
    body: { body, is_internal: isInternal },
  });
}

export async function assignTicket(id: number | string, assignedTo: number) {
  return apiClient<ApiData<SupportTicket>>({
    path: `/staff/tickets/${id}/assign`,
    method: "POST",
    body: { assigned_to: assignedTo },
  });
}

export async function escalateTicket(id: number | string, escalatedTo: number, reason?: string) {
  return apiClient<ApiData<SupportTicket>>({
    path: `/staff/tickets/${id}/escalate`,
    method: "POST",
    body: { escalated_to: escalatedTo, reason },
  });
}

export async function resolveTicket(id: number | string) {
  return apiClient<ApiData<SupportTicket>>({
    path: `/staff/tickets/${id}/resolve`,
    method: "POST",
    body: {},
  });
}

export async function closeTicket(id: number | string) {
  return apiClient<ApiData<SupportTicket>>({
    path: `/staff/tickets/${id}/close`,
    method: "POST",
    body: {},
  });
}

export async function listConversations(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CrmConversation[]>>({
    path: `/staff/conversations${qs ? `?${qs}` : ""}`,
  });
}

export async function getConversation(id: number | string) {
  return apiClient<ApiData<CrmConversation>>({ path: `/staff/conversations/${id}` });
}

export async function sendConversationMessage(id: number | string, body: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/conversations/${id}/messages`,
    method: "POST",
    body: { body, direction: "outbound" },
  });
}

export async function assignConversation(id: number | string, assignedTo: number) {
  return apiClient<ApiData<CrmConversation>>({
    path: `/staff/conversations/${id}/assign`,
    method: "POST",
    body: { assigned_to: assignedTo },
  });
}

export async function handoffConversation(id: number | string, handoffTo: number, reason?: string) {
  return apiClient<ApiData<CrmConversation>>({
    path: `/staff/conversations/${id}/handoff`,
    method: "POST",
    body: { handoff_to: handoffTo, reason },
  });
}

export async function setConversationAiMode(id: number | string, aiMode: string) {
  return apiClient<ApiData<CrmConversation>>({
    path: `/staff/conversations/${id}/ai-mode`,
    method: "POST",
    body: { ai_mode: aiMode },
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
