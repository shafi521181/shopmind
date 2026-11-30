import { apiClient, type ApiData } from "@/services/api-client";

export async function fetchPaymentsReport(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/finance/reports/payments${qs ? `?${qs}` : ""}`,
  });
}

export async function fetchLiabilities() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/finance/reports/liabilities" });
}

export async function fetchProfitability(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/finance/reports/profitability${qs ? `?${qs}` : ""}`,
  });
}

export async function fetchReceivablesSummary() {
  return apiClient<ApiData<Record<string, unknown>>>({ path: "/staff/finance/reports/receivables" });
}

export async function listTransactions(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/transactions${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getTransaction(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/finance/transactions/${id}`,
  });
}

export async function listSettlements(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/settlements${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getSettlement(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/finance/settlements/${id}`,
  });
}

export async function listCreditNotes(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/credit-notes${qs ? `?${qs}` : ""}`,
  });
}

export async function listReceivables(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/receivables${qs ? `?${qs}` : ""}`,
  });
}

export async function listChargebacks(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/chargebacks${qs ? `?${qs}` : ""}`,
  });
}

export async function getChargeback(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({ path: `/staff/finance/chargebacks/${id}` });
}

export async function listInvoices(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/invoices${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getInvoice(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({ path: `/staff/finance/invoices/${id}` });
}

export async function listRefunds(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/refunds${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getRefund(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({ path: `/staff/finance/refunds/${id}` });
}

export async function initiateOrderRefund(
  orderNumber: string,
  body: { amount_minor: number; idempotency_key: string; reason?: string },
) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/finance/orders/${encodeURIComponent(orderNumber)}/refunds`,
    method: "POST",
    body,
  });
}

export async function listReconciliationRecords(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/reconciliation-records${qs ? `?${qs}` : ""}`,
  });
}

export async function getBankImport(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({ path: `/staff/finance/bank-imports/${id}` });
}

export async function getCodRemittance(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({ path: `/staff/finance/cod-remittances/${id}` });
}

export async function listExceptions() {
  return apiClient<ApiData<Record<string, unknown>[]>>({ path: "/staff/finance/exceptions" });
}

export async function listBankImports() {
  return apiClient<ApiData<Record<string, unknown>[]>>({ path: "/staff/finance/bank-imports" });
}

export async function listCodRemittances() {
  return apiClient<ApiData<Record<string, unknown>[]>>({ path: "/staff/finance/cod-remittances" });
}

export async function listApprovals(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Record<string, unknown>[]>>({
    path: `/staff/finance/approvals${qs ? `?${qs}` : ""}`,
  });
}

export async function listPeriods() {
  return apiClient<ApiData<Record<string, unknown>[]>>({ path: "/staff/finance/periods" });
}

export async function listExports() {
  return apiClient<ApiData<Record<string, unknown>[]>>({ path: "/staff/finance/exports" });
}

export async function importSettlement(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/finance/settlements/import",
    method: "POST",
    body,
  });
}

export async function importBankStatement(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/finance/bank-statements/import",
    method: "POST",
    body,
  });
}

export async function matchBankImport(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/bank-statements/${id}/match`,
    method: "POST",
    body: {},
  });
}

export async function reconcileCod(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/cod-remittances/${id}/reconcile`,
    method: "POST",
    body: {},
  });
}

export async function reconcilePosShift(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/pos-shifts/${id}/reconcile`,
    method: "POST",
    body: {},
  });
}

export async function investigateException(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/exceptions/${id}/investigate`,
    method: "POST",
    body: {},
  });
}

export async function resolveException(id: number | string, status: string, notes?: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/exceptions/${id}/resolve`,
    method: "POST",
    body: { status, notes },
  });
}

export async function createCreditNote(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/finance/credit-notes",
    method: "POST",
    body,
  });
}

export async function issueCreditNote(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/credit-notes/${id}/issue`,
    method: "POST",
    body: {},
  });
}

export async function receivablePayment(id: number | string, amountMinor: number) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/receivables/${id}/payments`,
    method: "POST",
    body: { amount_minor: amountMinor },
  });
}

export async function requestWriteOff(id: number | string, notes?: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/receivables/${id}/write-off-request`,
    method: "POST",
    body: { notes },
  });
}

export async function writeOffReceivable(id: number | string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/receivables/${id}/write-off`,
    method: "POST",
    body: {},
  });
}

export async function openChargeback(body: Record<string, unknown>) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/finance/chargebacks",
    method: "POST",
    body,
  });
}

export async function resolveChargeback(id: number | string, status: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/chargebacks/${id}/resolve`,
    method: "POST",
    body: { status },
  });
}

export async function decideApproval(id: number | string, decision: string, notes?: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/approvals/${id}/decide`,
    method: "POST",
    body: { decision, notes },
  });
}

export async function requestPeriodClose(periodKey: string, notes?: string) {
  return apiClient<ApiData<unknown>>({
    path: "/staff/finance/periods/close-request",
    method: "POST",
    body: { period_key: periodKey, notes },
  });
}

export async function closePeriod(id: number | string, notes?: string) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/finance/periods/${id}/close`,
    method: "POST",
    body: { notes },
  });
}

export async function queueExport(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/finance/exports",
    method: "POST",
    body,
  });
}

export async function showExport(id: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({ path: `/staff/finance/exports/${id}` });
}
