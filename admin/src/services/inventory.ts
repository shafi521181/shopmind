import { apiClient, type ApiData } from "@/services/api-client";

export type Warehouse = {
  id: number;
  code?: string | null;
  name: string;
  status?: string;
  division?: string | null;
  district?: string | null;
  address?: string | null;
  phone?: string | null;
  is_default?: boolean;
  bins?: WarehouseBin[];
};

export type WarehouseBin = {
  id: number;
  code: string;
  name?: string | null;
  status?: string;
  warehouse_id?: number;
};

export type InventoryBalance = {
  id: number;
  warehouse_id: number;
  warehouse_bin_id?: number | null;
  product_variant_id: number;
  available?: number;
  warehouse?: { id: number; code?: string | null; name: string } | null;
  variant?: {
    id: number;
    sku: string;
    name: string;
    product_id: number;
    product?: { id: number; name: string; slug: string } | null;
  } | null;
  classifications?: Record<string, number>;
  reorder_point?: number | null;
  reorder_quantity?: number | null;
  updated_at?: string;
};

export type InventoryMovement = {
  id: number;
  movement_ref?: string;
  type?: string;
  warehouse_id?: number;
  product_variant_id?: number;
  warehouse?: { id: number; code?: string | null; name: string } | null;
  variant?: { id: number; sku: string; name: string } | null;
  quantity_delta?: number;
  quantity_after?: number;
  classification?: string;
  occurred_at?: string;
  reason_code?: string | null;
  notes?: string | null;
};

export type InventoryAlert = {
  id: number;
  type?: string;
  status?: string;
  warehouse_id?: number;
  product_variant_id?: number;
  threshold?: number;
  available_at_trigger?: number;
  message?: string;
  triggered_at?: string;
};

export type PurchaseOrder = {
  id: number;
  number?: string;
  po_number?: string;
  status: string;
  supplier_id: number;
  warehouse_id: number;
  currency_code?: string;
  expected_at?: string | null;
  lines?: PurchaseOrderLine[];
  created_at?: string;
};

export type PurchaseOrderLine = {
  id: number;
  product_variant_id: number;
  quantity_ordered: number;
  quantity_received?: number;
  unit_cost_amount_minor: number;
};

export type Supplier = {
  id: number;
  code?: string | null;
  name: string;
  contact_name?: string | null;
  status?: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  currency_code?: string;
  payment_terms?: string | null;
  internal_notes?: string | null;
  purchase_orders_count?: number;
  variants_count?: number;
  variants?: Array<{
    id: number;
    sku: string;
    name: string;
    product?: { id: number; name: string; slug: string } | null;
    pivot?: {
      supplier_sku?: string | null;
      unit_cost_amount_minor?: number | null;
      lead_time_days?: number | null;
      is_preferred?: boolean;
    };
  }>;
};

export type StockTransfer = {
  id: number;
  status: string;
  from_warehouse_id: number;
  to_warehouse_id: number;
  notes?: string | null;
  lines?: Array<{
    id: number;
    product_variant_id: number;
    quantity_sent: number;
    quantity_received?: number;
  }>;
};

export type CycleCount = {
  id: number;
  status: string;
  warehouse_id: number;
  lines?: Array<{
    id: number;
    product_variant_id: number;
    counted_quantity: number;
    system_quantity?: number;
    variance?: number;
  }>;
};

export type InventoryReservation = {
  id: number;
  status: string;
  warehouse_id: number;
  product_variant_id: number;
  quantity: number;
  owner_type?: string;
  owner_id?: number;
  expires_at?: string | null;
};

export type InventoryAdjustment = {
  id: number;
  status: string;
  warehouse_id: number;
  product_variant_id: number;
  quantity_delta: number;
  reason_code?: string;
  classification?: string;
};

export async function listWarehouses() {
  return apiClient<ApiData<Warehouse[]>>({ path: "/staff/inventory/warehouses" });
}

export async function createWarehouse(body: Record<string, unknown>) {
  return apiClient<ApiData<Warehouse>>({
    path: "/staff/inventory/warehouses",
    method: "POST",
    body,
  });
}

export async function updateWarehouse(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Warehouse>>({
    path: `/staff/inventory/warehouses/${id}`,
    method: "PATCH",
    body,
  });
}

export async function createBin(warehouseId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<WarehouseBin>>({
    path: `/staff/inventory/warehouses/${warehouseId}/bins`,
    method: "POST",
    body,
  });
}

export async function listBalances(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<InventoryBalance[]>>({
    path: `/staff/inventory/balances${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function exportBalances(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<InventoryBalance[]>>({
    path: `/staff/inventory/balances/export${qs ? `?${qs}` : ""}`,
  });
}

export async function lookupVariants(q: string) {
  return apiClient<ApiData<Array<{ id: number; sku: string; name: string; product_name?: string | null }>>>({
    path: `/staff/inventory/variants/lookup?q=${encodeURIComponent(q)}`,
  });
}

export async function updateReorder(balanceId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<InventoryBalance>>({
    path: `/staff/inventory/balances/${balanceId}/reorder`,
    method: "PATCH",
    body,
  });
}

export async function listMovements(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<InventoryMovement[]>>({
    path: `/staff/inventory/movements${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function listAdjustments(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<InventoryAdjustment[]>>({
    path: `/staff/inventory/adjustments${qs ? `?${qs}` : ""}`,
  });
}

export async function createAdjustment(body: Record<string, unknown>) {
  return apiClient<ApiData<InventoryAdjustment>>({
    path: "/staff/inventory/adjustments",
    method: "POST",
    body,
  });
}

export async function approveAdjustment(id: number | string, note?: string) {
  return apiClient<ApiData<InventoryAdjustment>>({
    path: `/staff/inventory/adjustments/${id}/approve`,
    method: "POST",
    body: { note },
  });
}

export async function rejectAdjustment(id: number | string, note?: string) {
  return apiClient<ApiData<InventoryAdjustment>>({
    path: `/staff/inventory/adjustments/${id}/reject`,
    method: "POST",
    body: { note },
  });
}

export async function createReservation(body: Record<string, unknown>) {
  return apiClient<ApiData<InventoryReservation>>({
    path: "/staff/inventory/reservations",
    method: "POST",
    body,
  });
}

export async function releaseReservation(id: number | string) {
  return apiClient<ApiData<InventoryReservation>>({
    path: `/staff/inventory/reservations/${id}/release`,
    method: "POST",
    body: {},
  });
}

export async function convertReservation(id: number | string) {
  return apiClient<ApiData<InventoryReservation>>({
    path: `/staff/inventory/reservations/${id}/convert`,
    method: "POST",
    body: {},
  });
}

export async function expireReservations() {
  return apiClient<ApiData<{ expired: number }>>({
    path: "/staff/inventory/reservations/expire-due",
    method: "POST",
    body: {},
  });
}

export async function createTransfer(body: Record<string, unknown>) {
  return apiClient<ApiData<StockTransfer>>({
    path: "/staff/inventory/transfers",
    method: "POST",
    body,
  });
}

export async function getTransfer(id: number | string) {
  return apiClient<ApiData<StockTransfer>>({ path: `/staff/inventory/transfers/${id}` });
}

export async function shipTransfer(id: number | string) {
  return apiClient<ApiData<StockTransfer>>({
    path: `/staff/inventory/transfers/${id}/ship`,
    method: "POST",
    body: {},
  });
}

export async function receiveTransfer(id: number | string, received?: Record<string, number>) {
  return apiClient<ApiData<StockTransfer>>({
    path: `/staff/inventory/transfers/${id}/receive`,
    method: "POST",
    body: received ? { received } : {},
  });
}

export async function cancelTransfer(id: number | string) {
  return apiClient<ApiData<StockTransfer>>({
    path: `/staff/inventory/transfers/${id}/cancel`,
    method: "POST",
    body: {},
  });
}

export async function listPurchaseOrders(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<PurchaseOrder[]>>({
    path: `/staff/inventory/purchase-orders${qs ? `?${qs}` : ""}`,
  });
}

export async function getPurchaseOrder(id: number | string) {
  return apiClient<ApiData<PurchaseOrder>>({ path: `/staff/inventory/purchase-orders/${id}` });
}

export async function createPurchaseOrder(body: Record<string, unknown>) {
  return apiClient<ApiData<PurchaseOrder>>({
    path: "/staff/inventory/purchase-orders",
    method: "POST",
    body,
  });
}

export async function submitPurchaseOrder(id: number | string) {
  return apiClient<ApiData<PurchaseOrder>>({
    path: `/staff/inventory/purchase-orders/${id}/submit`,
    method: "POST",
    body: {},
  });
}

export async function cancelPurchaseOrder(id: number | string) {
  return apiClient<ApiData<PurchaseOrder>>({
    path: `/staff/inventory/purchase-orders/${id}/cancel`,
    method: "POST",
    body: {},
  });
}

export async function listSuppliers(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Supplier[]>>({
    path: `/staff/inventory/suppliers${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getSupplier(id: number | string) {
  return apiClient<ApiData<Supplier>>({ path: `/staff/inventory/suppliers/${id}` });
}

export async function createSupplier(body: Record<string, unknown>) {
  return apiClient<ApiData<Supplier>>({
    path: "/staff/inventory/suppliers",
    method: "POST",
    body,
  });
}

export async function updateSupplier(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<Supplier>>({
    path: `/staff/inventory/suppliers/${id}`,
    method: "PATCH",
    body,
  });
}

export async function syncSupplierVariants(
  id: number | string,
  variants: Array<{
    product_variant_id: number;
    supplier_sku?: string | null;
    unit_cost_amount_minor?: number | null;
    lead_time_days?: number | null;
    is_preferred?: boolean;
  }>,
) {
  return apiClient<ApiData<Supplier>>({
    path: `/staff/inventory/suppliers/${id}/variants`,
    method: "PUT",
    body: { variants },
  });
}

export async function listReservations(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<InventoryReservation[]>>({
    path: `/staff/inventory/reservations${qs ? `?${qs}` : ""}`,
  });
}

export async function listTransfers(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<StockTransfer[]>>({
    path: `/staff/inventory/transfers${qs ? `?${qs}` : ""}`,
  });
}

export async function createCycleCount(body: Record<string, unknown>) {
  return apiClient<ApiData<CycleCount>>({
    path: "/staff/inventory/cycle-counts",
    method: "POST",
    body,
  });
}

export async function getCycleCount(id: number | string) {
  return apiClient<ApiData<CycleCount>>({ path: `/staff/inventory/cycle-counts/${id}` });
}

export async function postCycleCount(id: number | string) {
  return apiClient<ApiData<CycleCount>>({
    path: `/staff/inventory/cycle-counts/${id}/post`,
    method: "POST",
    body: {},
  });
}

export async function createGoodsReceipt(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/staff/inventory/goods-receipts",
    method: "POST",
    body,
  });
}

export async function listAlerts(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<InventoryAlert[]>>({
    path: `/staff/inventory/alerts${qs ? `?${qs}` : ""}`,
  });
}

export async function acknowledgeAlert(id: number | string) {
  return apiClient<ApiData<InventoryAlert>>({
    path: `/staff/inventory/alerts/${id}/acknowledge`,
    method: "POST",
    body: {},
  });
}

export async function listReplenishment(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<unknown[]>>({
    path: `/staff/inventory/replenishment-suggestions${qs ? `?${qs}` : ""}`,
  });
}
