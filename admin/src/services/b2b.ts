import { apiClient, type ApiData } from "@/services/api-client";

export type Company = {
  id: number;
  name: string;
  slug?: string | null;
  status?: string;
  tax_id?: string | null;
  billing_email?: string | null;
  currency_code?: string;
  credit_limit_amount_minor?: number;
  payment_terms_days?: number | null;
  contacts?: CompanyContact[];
  contracts?: unknown[];
};

export type CompanyContact = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role_title?: string | null;
  is_primary?: boolean;
};

export type Rfq = {
  id: number;
  status: string;
  company_id: number;
  notes?: string | null;
  priority?: string;
  lines?: RfqLine[];
  assigned_to?: number | null;
};

export type RfqLine = {
  id: number;
  product_variant_id?: number | null;
  description?: string | null;
  quantity: number;
};

export type Quotation = {
  id: number;
  status: string;
  company_id?: number;
  rfq_id?: number | null;
  notes?: string | null;
  valid_until?: string | null;
  lines?: Array<{
    id: number;
    product_variant_id: number;
    quantity: number;
    unit_price_amount_minor: number;
    description?: string | null;
  }>;
  total_amount_minor?: number;
};

export async function listCompanies() {
  return apiClient<ApiData<Company[]>>({ path: "/staff/b2b/companies" });
}

export async function getCompany(id: number | string) {
  return apiClient<ApiData<Company>>({ path: `/staff/b2b/companies/${id}` });
}

export async function createCompany(body: Record<string, unknown>) {
  return apiClient<ApiData<Company>>({
    path: "/staff/b2b/companies",
    method: "POST",
    body,
  });
}

export async function updateCompany(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Company>>({
    path: `/staff/b2b/companies/${id}`,
    method: "PATCH",
    body,
  });
}

export async function addCompanyContact(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CompanyContact>>({
    path: `/staff/b2b/companies/${id}/contacts`,
    method: "POST",
    body,
  });
}

export async function listRfqs(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Rfq[]>>({
    path: `/staff/b2b/rfqs${qs ? `?${qs}` : ""}`,
  });
}

export async function getRfq(id: number | string) {
  return apiClient<ApiData<Rfq>>({ path: `/staff/b2b/rfqs/${id}` });
}

export async function createRfq(body: Record<string, unknown>) {
  return apiClient<ApiData<Rfq>>({
    path: "/staff/b2b/rfqs",
    method: "POST",
    body,
  });
}

export async function assignRfq(id: number | string, assignedTo: number) {
  return apiClient<ApiData<Rfq>>({
    path: `/staff/b2b/rfqs/${id}/assign`,
    method: "POST",
    body: { assigned_to: assignedTo },
  });
}

export async function listQuotations(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Quotation[]>>({
    path: `/staff/b2b/quotations${qs ? `?${qs}` : ""}`,
  });
}

export async function getQuotation(id: number | string) {
  return apiClient<ApiData<Quotation>>({ path: `/staff/b2b/quotations/${id}` });
}

export async function buildQuotation(rfqId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Quotation>>({
    path: `/staff/b2b/rfqs/${rfqId}/quotations`,
    method: "POST",
    body,
  });
}

export async function reviseQuotation(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Quotation>>({
    path: `/staff/b2b/quotations/${id}/revise`,
    method: "POST",
    body,
  });
}

export async function submitQuotation(id: number | string) {
  return apiClient<ApiData<Quotation>>({
    path: `/staff/b2b/quotations/${id}/submit`,
    method: "POST",
    body: {},
  });
}

export async function approveQuotation(id: number | string) {
  return apiClient<ApiData<Quotation>>({
    path: `/staff/b2b/quotations/${id}/approve`,
    method: "POST",
    body: {},
  });
}

export async function sendQuotation(id: number | string) {
  return apiClient<ApiData<Quotation>>({
    path: `/staff/b2b/quotations/${id}/send`,
    method: "POST",
    body: {},
  });
}

export async function acceptQuotation(id: number | string) {
  return apiClient<ApiData<Quotation>>({
    path: `/staff/b2b/quotations/${id}/accept`,
    method: "POST",
    body: {},
  });
}

export async function convertQuotation(id: number | string, body?: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/b2b/quotations/${id}/convert`,
    method: "POST",
    body: body ?? {},
  });
}

export async function createPriceList(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/b2b/price-lists",
    method: "POST",
    body,
  });
}

export async function upsertPriceListItem(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/b2b/price-lists/${id}/items`,
    method: "POST",
    body,
  });
}

export async function createContract(companyId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/b2b/companies/${companyId}/contracts`,
    method: "POST",
    body,
  });
}

export async function resolvePricing(
  companyId: number | string,
  params: { product_variant_id: string; quantity?: string },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/b2b/companies/${companyId}/pricing/resolve?${qs}`,
  });
}

export async function fetchReceivables() {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/finance/reports/receivables",
  });
}

export async function setCompanyCreditLimit(companyId: number | string, creditLimitMinor: number) {
  return apiClient<ApiData<Company>>({
    path: `/staff/finance/companies/${companyId}/credit-limit`,
    method: "POST",
    body: { credit_limit_amount_minor: creditLimitMinor },
  });
}
