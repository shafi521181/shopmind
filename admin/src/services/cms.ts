import { apiClient, type ApiData } from "@/services/api-client";
import { uploadFormWithProgress } from "@/lib/upload";

export type CmsPage = {
  id: number;
  title: string;
  slug: string;
  locale?: string;
  status: string;
  workflow_status?: string;
  template?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  canonical_url?: string | null;
  og_image_path?: string | null;
  noindex?: boolean;
  sections?: CmsSection[];
  sections_count?: number;
  scheduled_publish_at?: string | null;
  published_at?: string | null;
  archived_at?: string | null;
  lock_version?: number;
  updated_at?: string;
  meta?: Record<string, unknown> | null;
};

export type CmsSection = {
  id?: number;
  key: string;
  type: string;
  content: Record<string, unknown>;
  sort_order?: number;
  is_homepage?: boolean;
  is_enabled?: boolean;
  visibility?: { desktop?: boolean; mobile?: boolean } | null;
  layout_variant?: string | null;
  layout?: Record<string, unknown> | null;
  style?: Record<string, unknown> | null;
  data_source?: Record<string, unknown> | null;
  schema_version?: number;
  global_section_id?: number | null;
};

export type CmsSectionSchema = {
  type: string;
  display_name?: string;
  category?: string;
  description?: string;
  version?: number;
  config_schema?: Record<string, unknown>;
  default_config?: Record<string, unknown>;
  layout_variants?: string[];
  default_layout_variant?: string | null;
  allowed_page_types?: string[] | null;
  data_sources?: string[];
  required_content_fields?: string[];
};

export type CmsArticle = {
  id: number;
  title: string;
  slug: string;
  locale?: string;
  type?: string;
  status: string;
  workflow_status?: string;
  excerpt?: string | null;
  body?: string | null;
  hero_image_path?: string | null;
  media_refs?: unknown[];
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  canonical_url?: string | null;
  og_image_path?: string | null;
  noindex?: boolean;
};

export type CmsRevision = {
  id?: number;
  version?: number;
  label?: string | null;
  change_summary?: string | null;
  includes_sections?: boolean;
  created_at?: string;
  note?: string | null;
  snapshot?: unknown;
};

export type CmsGlobalSection = {
  id: number;
  key: string;
  type: string;
  locale?: string;
  status?: string;
  is_enabled?: boolean;
  content?: Record<string, unknown>;
  layout?: Record<string, unknown> | null;
  style?: Record<string, unknown> | null;
  data_source?: Record<string, unknown> | null;
  visibility?: { desktop?: boolean; mobile?: boolean } | null;
  layout_variant?: string | null;
  published_at?: string | null;
  page_sections?: CmsSection[];
};

export type CmsMediaAsset = {
  id: number;
  path: string;
  filename: string;
  alt_text?: string | null;
  url?: string;
  mime?: string | null;
  size_bytes?: number | null;
  width?: number | null;
  height?: number | null;
  usages_count?: number;
  usages?: Array<{ id: number; usable_type: string; usable_id: number; field_key?: string | null }>;
  created_at?: string | null;
};

export type CmsNavMenu = {
  id: number;
  location: string;
  name: string;
  locale?: string;
  is_published?: boolean;
  items?: CmsNavItem[];
};

export type CmsNavItem = {
  id: number;
  label: string;
  link_type?: string;
  link_value?: string | null;
  parent_id?: number | null;
  sort_order?: number;
  is_enabled?: boolean;
};

export type CmsFormDefinition = {
  id: number;
  key: string;
  name: string;
  locale?: string;
  fields: Array<Record<string, unknown>>;
  settings?: Record<string, unknown> | null;
  is_enabled?: boolean;
};

export async function listPages(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CmsPage[]>>({
    path: `/staff/cms/pages${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getPage(id: number | string) {
  return apiClient<ApiData<{ page: CmsPage; seo?: Record<string, unknown>; schedules?: unknown[] }>>({
    path: `/staff/cms/pages/${id}`,
  });
}

export async function createPage(body: Record<string, unknown>) {
  return apiClient<ApiData<CmsPage>>({ path: "/staff/cms/pages", method: "POST", body });
}

export async function updatePage(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsPage>>({ path: `/staff/cms/pages/${id}`, method: "PATCH", body });
}

export async function duplicatePage(id: number | string) {
  return apiClient<ApiData<CmsPage>>({ path: `/staff/cms/pages/${id}/duplicate`, method: "POST", body: {} });
}

export async function archivePage(id: number | string) {
  return apiClient<ApiData<CmsPage>>({ path: `/staff/cms/pages/${id}/archive`, method: "POST", body: {} });
}

export async function restorePage(id: number | string) {
  return apiClient<ApiData<CmsPage>>({ path: `/staff/cms/pages/${id}/restore`, method: "POST", body: {} });
}

export async function listSectionSchemas() {
  return apiClient<ApiData<CmsSectionSchema[]>>({ path: "/staff/cms/section-schemas" });
}

export async function upsertSection(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsSection>>({
    path: `/staff/cms/pages/${id}/sections`,
    method: "POST",
    body,
  });
}

export async function reorderSections(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsSection[]>>({
    path: `/staff/cms/pages/${id}/sections/reorder`,
    method: "POST",
    body,
  });
}

export async function batchSaveSections(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsPage>>({
    path: `/staff/cms/pages/${id}/sections/batch`,
    method: "POST",
    body,
  });
}

export async function setSectionEnabled(pageId: number | string, sectionId: number | string, is_enabled: boolean) {
  return apiClient<ApiData<CmsSection>>({
    path: `/staff/cms/pages/${pageId}/sections/${sectionId}/enable`,
    method: "POST",
    body: { is_enabled },
  });
}

export async function setSectionVisibility(
  pageId: number | string,
  sectionId: number | string,
  visibility: { desktop?: boolean; mobile?: boolean },
) {
  return apiClient<ApiData<CmsSection>>({
    path: `/staff/cms/pages/${pageId}/sections/${sectionId}/visibility`,
    method: "POST",
    body: { visibility },
  });
}

export async function duplicateSection(pageId: number | string, sectionId: number | string) {
  return apiClient<ApiData<CmsSection>>({
    path: `/staff/cms/pages/${pageId}/sections/${sectionId}/duplicate`,
    method: "POST",
    body: {},
  });
}

export async function deleteSection(pageId: number | string, sectionId: number | string) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/cms/pages/${pageId}/sections/${sectionId}`,
    method: "DELETE",
  });
}

export async function submitPage(id: number | string) {
  return apiClient<ApiData<CmsPage>>({ path: `/staff/cms/pages/${id}/submit`, method: "POST", body: {} });
}

export async function rejectPage(id: number | string, reason?: string) {
  return apiClient<ApiData<CmsPage>>({
    path: `/staff/cms/pages/${id}/reject`,
    method: "POST",
    body: { reason },
  });
}

export async function approvePage(id: number | string) {
  return apiClient<ApiData<CmsPage>>({ path: `/staff/cms/pages/${id}/approve`, method: "POST", body: {} });
}

export async function publishPage(id: number | string, publish_at?: string) {
  return apiClient<ApiData<CmsPage>>({
    path: `/staff/cms/pages/${id}/publish`,
    method: "POST",
    body: publish_at ? { publish_at } : {},
  });
}

export async function cancelPageSchedule(id: number | string) {
  return apiClient<ApiData<CmsPage>>({
    path: `/staff/cms/pages/${id}/cancel-schedule`,
    method: "POST",
    body: {},
  });
}

export async function issuePreviewToken(id: number | string, body?: Record<string, unknown>) {
  return apiClient<ApiData<{ token: string; expires_at: string; preview_path: string }>>({
    path: `/staff/cms/pages/${id}/preview-token`,
    method: "POST",
    body: body ?? {},
  });
}

export async function listRevisions(id: number | string) {
  return apiClient<ApiData<CmsRevision[]>>({ path: `/staff/cms/pages/${id}/revisions` });
}

export async function compareRevisions(id: number | string, left: number, right: number) {
  return apiClient<ApiData<{ left: unknown; right: unknown; changed_keys: string[] }>>({
    path: `/staff/cms/pages/${id}/revisions/compare?left=${left}&right=${right}`,
  });
}

export async function rollbackPage(id: number | string, version: number) {
  return apiClient<ApiData<CmsPage>>({
    path: `/staff/cms/pages/${id}/rollback`,
    method: "POST",
    body: { version },
  });
}

export async function listGlobalSections(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CmsGlobalSection[]>>({
    path: `/staff/cms/global-sections${qs ? `?${qs}` : ""}`,
  });
}

export async function getGlobalSection(id: number | string) {
  return apiClient<ApiData<CmsGlobalSection & { page_sections?: Array<{ id: number; cms_page_id: number; page?: { id: number; title: string; slug: string; status: string } }> }>>({
    path: `/staff/cms/global-sections/${id}`,
  });
}

export async function createGlobalSection(body: Record<string, unknown>) {
  return apiClient<ApiData<CmsGlobalSection>>({ path: "/staff/cms/global-sections", method: "POST", body });
}

export async function updateGlobalSection(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsGlobalSection>>({
    path: `/staff/cms/global-sections/${id}`,
    method: "PATCH",
    body,
  });
}

export async function attachGlobalSection(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsSection>>({
    path: `/staff/cms/global-sections/${id}/attach`,
    method: "POST",
    body,
  });
}

export async function publishGlobalSection(id: number | string) {
  return apiClient<ApiData<CmsGlobalSection>>({
    path: `/staff/cms/global-sections/${id}/publish`,
    method: "POST",
    body: {},
  });
}

export async function archiveGlobalSection(id: number | string, force = false) {
  return apiClient<ApiData<CmsGlobalSection>>({
    path: `/staff/cms/global-sections/${id}/archive`,
    method: "POST",
    body: { force },
  });
}

export async function detachGlobalSection(sectionId: number | string) {
  return apiClient<ApiData<CmsSection>>({
    path: `/staff/cms/sections/${sectionId}/detach-global`,
    method: "POST",
    body: {},
  });
}

export async function listCmsMedia(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CmsMediaAsset[]>>({
    path: `/staff/cms/media${qs ? `?${qs}` : ""}`,
  });
}

export async function uploadCmsMedia(
  file: File,
  altText?: string,
  onProgress?: (percent: number) => void,
) {
  const form = new FormData();
  form.append("file", file);
  if (altText) form.append("alt_text", altText);
  if (onProgress) {
    return uploadFormWithProgress<ApiData<CmsMediaAsset>>("/staff/cms/media", form, onProgress);
  }
  return apiClient<ApiData<CmsMediaAsset>>({
    path: "/staff/cms/media",
    method: "POST",
    body: form,
  });
}

export async function updateCmsMedia(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsMediaAsset>>({ path: `/staff/cms/media/${id}`, method: "PATCH", body });
}

export async function deleteCmsMedia(id: number | string, force = false) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/cms/media/${id}${force ? "?force=1" : ""}`,
    method: "DELETE",
  });
}

export async function listNavMenus() {
  return apiClient<ApiData<CmsNavMenu[]>>({ path: "/staff/cms/navigation" });
}

export async function upsertNavMenu(body: Record<string, unknown>) {
  return apiClient<ApiData<CmsNavMenu>>({ path: "/staff/cms/navigation", method: "POST", body });
}

export async function addNavItem(menuId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsNavItem>>({
    path: `/staff/cms/navigation/${menuId}/items`,
    method: "POST",
    body,
  });
}

export async function updateNavItem(itemId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsNavItem>>({
    path: `/staff/cms/navigation-items/${itemId}`,
    method: "PATCH",
    body,
  });
}

export async function deleteNavItem(itemId: number | string) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/cms/navigation-items/${itemId}`,
    method: "DELETE",
  });
}

export async function reorderNavItems(
  menuId: number | string,
  items: Array<{ id: number; sort_order: number; parent_id?: number | null }>,
) {
  return apiClient<ApiData<CmsNavItem[]>>({
    path: `/staff/cms/navigation/${menuId}/reorder`,
    method: "POST",
    body: { items },
  });
}

export async function listForms() {
  return apiClient<ApiData<CmsFormDefinition[]>>({ path: "/staff/cms/forms" });
}

export async function upsertForm(body: Record<string, unknown>) {
  return apiClient<ApiData<CmsFormDefinition>>({ path: "/staff/cms/forms", method: "POST", body });
}

export async function listFormSubmissions(formId: number | string) {
  return apiClient<ApiData<Array<Record<string, unknown>>>>({
    path: `/staff/cms/forms/${formId}/submissions`,
  });
}

export async function handleFormSubmission(submissionId: number | string, status = "handled") {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/cms/form-submissions/${submissionId}/handle`,
    method: "POST",
    body: { status },
  });
}

export async function listSchedules(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown[]>>({
    path: `/staff/cms/schedules${qs ? `?${qs}` : ""}`,
  });
}

export async function cancelSchedule(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/cms/schedules/${id}/cancel`,
    method: "POST",
    body: {},
  });
}

export async function processDueSchedules() {
  return apiClient<ApiData<{ processed: number }>>({
    path: "/staff/cms/schedules/process-due",
    method: "POST",
    body: {},
  });
}

export async function listArticles(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CmsArticle[]>>({
    path: `/staff/cms/articles${qs ? `?${qs}` : ""}`,
  });
}

export async function getArticle(id: number | string) {
  return apiClient<ApiData<{ article: CmsArticle; seo?: Record<string, unknown> }>>({
    path: `/staff/cms/articles/${id}`,
  });
}

export async function createArticle(body: Record<string, unknown>) {
  return apiClient<ApiData<CmsArticle>>({ path: "/staff/cms/articles", method: "POST", body });
}

export async function updateArticle(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CmsArticle>>({ path: `/staff/cms/articles/${id}`, method: "PATCH", body });
}

export async function submitArticle(id: number | string) {
  return apiClient<ApiData<CmsArticle>>({ path: `/staff/cms/articles/${id}/submit`, method: "POST", body: {} });
}

export async function approveArticle(id: number | string) {
  return apiClient<ApiData<CmsArticle>>({ path: `/staff/cms/articles/${id}/approve`, method: "POST", body: {} });
}

export async function publishArticle(id: number | string) {
  return apiClient<ApiData<CmsArticle>>({ path: `/staff/cms/articles/${id}/publish`, method: "POST", body: {} });
}

export type SeoRedirectRow = {
  id: number;
  from_path: string;
  to_path: string;
  status_code: number;
  is_active: boolean;
  note?: string | null;
};

export async function listRedirects(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<SeoRedirectRow[]>>({
    path: `/staff/cms/redirects${qs ? `?${qs}` : ""}`,
  });
}

export async function createRedirect(body: Record<string, unknown>) {
  return apiClient<ApiData<SeoRedirectRow>>({ path: "/staff/cms/redirects", method: "POST", body });
}

export async function updateRedirect(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<SeoRedirectRow>>({
    path: `/staff/cms/redirects/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteRedirect(id: number | string) {
  return apiClient<ApiData<{ deleted: boolean }>>({
    path: `/staff/cms/redirects/${id}`,
    method: "DELETE",
  });
}

export type SeoAuditItem = {
  entity: string;
  id: number;
  name: string;
  slug: string;
  seo_title?: string | null;
  seo_description?: string | null;
  canonical_url?: string | null;
  og_image_path?: string | null;
  noindex?: boolean;
  warnings: string[];
};

export async function fetchSeoAudit() {
  return apiClient<
    ApiData<{
      summary: { total_audited: number; with_warnings: number; active_redirects: number };
      items: SeoAuditItem[];
    }>
  >({ path: "/staff/seo/audit" });
}

export async function getHomepage(locale = "en") {
  return apiClient<ApiData<{ page: CmsPage | null; sections: CmsSection[]; seo?: unknown }>>({
    path: `/cms/homepage?locale=${locale}`,
  });
}
