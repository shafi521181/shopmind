import { apiClient, type ApiData } from "@/services/api-client";

export type StaffUser = {
  id: number;
  name: string;
  email: string;
  staff_role?: string | null;
  status?: string;
  last_login_at?: string | null;
  suspended_at?: string | null;
  suspension_reason?: string | null;
  teams?: Array<{ id: number; name: string; slug?: string }>;
  roles?: Array<{ id: number; name: string; slug: string; permissions?: string[] }>;
  permissions?: string[];
  recent_activity?: Array<{
    id: number;
    action: string;
    subject_type?: string | null;
    subject_id?: string | number | null;
    occurred_at?: string | null;
    ip?: string | null;
  }>;
};

export async function listStaff(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<StaffUser[] | { data: StaffUser[] }>>({
    path: `/staff/users${qs ? `?${qs}` : ""}`,
  });
}

export async function getStaff(id: number | string) {
  return apiClient<ApiData<StaffUser>>({ path: `/staff/users/${id}` });
}

export async function updateStaff(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<StaffUser>>({ path: `/staff/users/${id}`, method: "PATCH", body });
}

export async function suspendStaff(id: number | string, reason?: string) {
  return apiClient<ApiData<StaffUser>>({
    path: `/staff/users/${id}/suspend`,
    method: "POST",
    body: { reason },
  });
}

export async function activateStaff(id: number | string) {
  return apiClient<ApiData<StaffUser>>({
    path: `/staff/users/${id}/activate`,
    method: "POST",
    body: {},
  });
}

export async function listInvitations(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({ path: `/staff/invitations${qs ? `?${qs}` : ""}` });
}

export async function inviteStaff(body: Record<string, unknown>) {
  return apiClient<ApiData<{ invitation: unknown; invite_token: string; note?: string }>>({
    path: "/staff/invitations",
    method: "POST",
    body,
  });
}

export async function revokeInvitation(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/invitations/${id}/revoke`,
    method: "POST",
    body: {},
  });
}

export async function listDepartments() {
  return apiClient<ApiData<Array<{ id: number; name: string; slug: string }>>>({
    path: "/staff/departments",
  });
}

export async function createDepartment(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: "/staff/departments", method: "POST", body });
}

export async function listTeams() {
  return apiClient<ApiData<unknown[]>>({ path: "/staff/teams" });
}

export async function createTeam(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: "/staff/teams", method: "POST", body });
}

export async function fetchRbacRoles() {
  return apiClient<ApiData<unknown[]>>({ path: "/staff/rbac/roles" });
}

export async function createRbacRole(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: "/staff/rbac/roles", method: "POST", body });
}

export async function updateRbacRole(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: `/staff/rbac/roles/${id}`, method: "PATCH", body });
}

export async function deleteRbacRole(id: number | string) {
  return apiClient<ApiData<{ deleted: boolean }>>({ path: `/staff/rbac/roles/${id}`, method: "DELETE" });
}

export async function fetchPermissionCatalog() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/rbac/permissions" });
}

export async function fetchPermissionMatrix() {
  return apiClient<ApiData<{ matrix: Record<string, string[]>; default_deny: boolean }>>({
    path: "/staff/rbac/matrix",
  });
}

export async function previewPermissions(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/rbac/preview",
    method: "POST",
    body,
  });
}

export async function fetchSeparationOfDuties() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/rbac/separation-of-duties" });
}

export async function fetchAccessReviews() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/rbac/access-reviews" });
}

export async function listApprovalPolicies() {
  return apiClient<ApiData<unknown[]>>({ path: "/staff/approval-policies" });
}

export async function createApprovalPolicy(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: "/staff/approval-policies", method: "POST", body });
}

export async function listApprovalQueue(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({ path: `/staff/approvals/queue${qs ? `?${qs}` : ""}` });
}

export async function decideApproval(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/approvals/${id}/decide`,
    method: "POST",
    body,
  });
}

export async function fetchMfaStatus() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/security/mfa" });
}

export async function enrollMfa(label?: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/security/mfa/enroll",
    method: "POST",
    body: { label },
  });
}

export async function confirmMfa(factorId: number | string, code: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/security/mfa/${factorId}/confirm`,
    method: "POST",
    body: { code },
  });
}

export async function listSecurityEvents(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({ path: `/staff/security/events${qs ? `?${qs}` : ""}` });
}

export async function reviewSecurityEvent(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/security/events/${id}/review`,
    method: "POST",
    body,
  });
}

export async function listSessions(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/security/sessions${qs ? `?${qs}` : ""}`,
  });
}

export async function revokeUserSessions(userId: number | string) {
  return apiClient<{ message: string }>({
    path: `/staff/security/users/${userId}/revoke-sessions`,
    method: "POST",
    body: {},
  });
}

export async function listDevices(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown[]>>({
    path: `/staff/security/devices${qs ? `?${qs}` : ""}`,
  });
}

export async function revokeDevice(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/security/devices/${id}/revoke`,
    method: "POST",
    body: {},
  });
}

export async function listAuditEvents(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({ path: `/staff/audit-events${qs ? `?${qs}` : ""}` });
}

export async function getAuditEvent(id: number | string) {
  return apiClient<ApiData<unknown>>({ path: `/staff/audit-events/${id}` });
}

export async function listApiCredentials() {
  return apiClient<ApiData<unknown[]>>({ path: "/staff/api-credentials" });
}

export async function createApiCredential(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/api-credentials",
    method: "POST",
    body,
  });
}

export async function rotateApiCredential(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/api-credentials/${id}/rotate`,
    method: "POST",
    body: {},
  });
}

export async function revokeApiCredential(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/api-credentials/${id}/revoke`,
    method: "POST",
    body: {},
  });
}

export async function listWebhooks() {
  return apiClient<ApiData<unknown[]>>({ path: "/staff/webhooks" });
}

export async function createWebhook(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/webhooks",
    method: "POST",
    body,
  });
}

export async function listWebhookDeliveries(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({
    path: `/staff/webhook-deliveries${qs ? `?${qs}` : ""}`,
  });
}

export async function updateWebhook(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/webhooks/${id}`,
    method: "PATCH",
    body,
  });
}

export async function rotateWebhookSecret(id: number | string) {
  return apiClient<ApiData<{ id: number; secret: string; note?: string }>>({
    path: `/staff/webhooks/${id}/rotate-secret`,
    method: "POST",
    body: {},
  });
}

export async function deleteWebhook(id: number | string) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/webhooks/${id}`,
    method: "DELETE",
  });
}

export async function retryWebhookDelivery(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/webhook-deliveries/${id}/retry`,
    method: "POST",
    body: {},
  });
}

export async function listIntegrationEvents(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({
    path: `/staff/integration-events${qs ? `?${qs}` : ""}`,
  });
}

export async function listSettings(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown[]>>({ path: `/staff/settings${qs ? `?${qs}` : ""}` });
}

export async function upsertSetting(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: "/staff/settings", method: "PUT", body });
}

export async function listFeatureFlags() {
  return apiClient<ApiData<Array<{ id: number; key: string; enabled: boolean; description?: string }>>>({
    path: "/staff/feature-flags",
  });
}

export async function updateFeatureFlag(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: `/staff/feature-flags/${id}`, method: "PATCH", body });
}

export async function listNotificationTemplates(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown[]>>({
    path: `/staff/notification-templates${qs ? `?${qs}` : ""}`,
  });
}

export async function upsertNotificationTemplate(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/notification-templates",
    method: "PUT",
    body,
  });
}

export async function listRetentionPolicies() {
  return apiClient<ApiData<unknown[]>>({ path: "/staff/retention-policies" });
}

export async function upsertRetentionPolicy(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({ path: "/staff/retention-policies", method: "PUT", body });
}

export async function fetchPrivacyControls() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/privacy" });
}

export async function listConfigRevisions(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({
    path: `/staff/config-revisions${qs ? `?${qs}` : ""}`,
  });
}

export async function rollbackRevision(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/config-revisions/${id}/rollback`,
    method: "POST",
    body: {},
  });
}

export async function fetchSystemHealth() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/system-health" });
}

export type MailReadinessState = "MOCKED" | "CONFIGURED" | "AUTHORIZED" | "LIVE_VERIFIED" | string;

export type MailReadinessStream = {
  code: string;
  label: string;
  readiness: MailReadinessState;
  transport_mode?: string;
  marketing?: boolean;
  consent_note?: string;
  live_verified?: boolean;
};

export type MailReadinessReport = {
  live_verified_claim: boolean;
  accuracy_status: string;
  secrets_note?: string;
  live_sends_authorized?: boolean;
  queue_connection?: string;
  bounce_complaint_webhooks?: { implemented: boolean; note?: string };
  streams: MailReadinessStream[];
  blockers?: string[];
  onboarding_checklist?: string[];
};

export async function fetchMailReadiness() {
  return apiClient<ApiData<MailReadinessReport>>({ path: "/staff/mail/readiness" });
}

export async function listNotificationLogs(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown>>({
    path: `/staff/notification-logs${qs ? `?${qs}` : ""}`,
  });
}

export async function fetchMyNotifications() {
  return apiClient<
    ApiData<{
      unread_count: number;
      items: Array<{ id: string; title: string; href?: string; severity?: string }>;
    }>
  >({ path: "/staff/notifications/my" });
}
