import { apiClient, type ApiData } from "@/services/api-client";

export type OrderItem = {
  id: number;
  sku?: string;
  name?: string;
  quantity: number;
  quantity_allocated?: number;
  quantity_shipped?: number;
  quantity_cancelled?: number;
  unit_price_amount_minor?: number;
  line_total_amount_minor?: number;
};

export type OrderTimeline = {
  field?: string;
  from?: string | null;
  to?: string | null;
  note?: string | null;
  changed_at?: string | null;
  actor?: { id: number; name?: string } | null;
};

export type OrderShipment = {
  id: number;
  status?: string;
  carrier_code?: string | null;
  tracking_number?: string | null;
  packages?: unknown[];
};

export type PickTask = {
  id: number;
  status?: string;
  started_at?: string | null;
  completed_at?: string | null;
  lines?: Array<{
    id: number;
    order_item_id?: number;
    sku?: string | null;
    name?: string | null;
    variant_name?: string | null;
    bin_code?: string | null;
    quantity_requested?: number;
    quantity_picked?: number;
  }>;
};

export type FulfillmentAllocation = {
  id: number;
  status?: string;
  order_item_id?: number;
  quantity?: number;
};

export type StaffOrder = {
  id: number;
  order_number: string;
  channel?: string;
  status: string;
  payment_status: string;
  fulfillment_status?: string;
  shipping_status?: string;
  currency_code?: string;
  guest_email?: string | null;
  user_id?: number | null;
  customer_name?: string | null;
  customer_email?: string | null;
  items_count?: number | null;
  total_amount_minor?: number;
  totals?: {
    subtotal_amount_minor?: number;
    discount_amount_minor?: number;
    shipping_amount_minor?: number;
    tax_amount_minor?: number;
    total_amount_minor?: number;
  };
  shipping_address?: Record<string, unknown> | null;
  billing_address?: Record<string, unknown> | null;
  customer_note?: string | null;
  cancellation_reason?: string | null;
  customer?: { id: number; name?: string; email?: string } | null;
  shipping_method_code?: string | null;
  payment_method_code?: string | null;
  coupon_code?: string | null;
  warehouse?: { id: number; code?: string; name?: string } | null;
  placed_at?: string | null;
  confirmed_at?: string | null;
  confirmed_by?: number | null;
  cancelled_at?: string | null;
  cancellable?: boolean;
  items?: OrderItem[];
  timeline?: OrderTimeline[];
  notes?: Array<{
    id: number;
    note: string;
    author?: { id: number; name?: string } | null;
    created_at?: string | null;
  }>;
  returns?: ProductReturn[];
  payment_attempts?: Array<{
    attempt_ref?: string;
    provider?: string;
    method_code?: string;
    status?: string;
    currency_code?: string;
    amount_minor?: number;
    is_sandbox?: boolean;
    provider_session_id?: string | null;
    provider_txn_id?: string | null;
    reconciliation_error?: string | null;
    attempted_at?: string | null;
    finalized_at?: string | null;
  }>;
  shipments?: OrderShipment[];
  allocations?: FulfillmentAllocation[];
  pick_tasks?: PickTask[];
  pickTasks?: PickTask[];
};

export type ProductReturn = {
  id: number;
  status: string;
  order_id?: number;
  reason_code?: string | null;
  items?: Array<{
    id: number;
    order_item_id: number;
    quantity: number;
  }>;
  inspections?: Array<{
    id: number;
    result?: string;
    notes?: string | null;
  }>;
  refunds?: Array<{
    id: number;
    amount_minor?: number;
    status?: string;
  }>;
};

export async function listOrders(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<StaffOrder[]>>({
    path: `/staff/orders${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function ordersSummary(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<
    ApiData<{ total: number; placed: number; delivered: number; cancelled: number }>
  >({
    path: `/staff/orders/summary${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getOrder(orderNumber: string) {
  return apiClient<ApiData<StaffOrder>>({ path: `/staff/orders/${orderNumber}` });
}

export type FraudRiskReason = {
  code: string;
  points: number;
  detail: string;
};

export type FraudRiskAssessment = {
  available: boolean;
  score?: number;
  band?: string;
  reasons?: FraudRiskReason[];
  signal_snapshot?: Record<string, unknown>;
  ruleset_version?: string;
  assessed_at?: string | null;
  review_status?: string;
  reviewed_at?: string | null;
  reviewed_by?: number | null;
  review_note?: string | null;
  advisory_only?: boolean;
  auto_action?: string;
  accuracy_status?: string;
  false_positive_note?: string;
  retention_days?: number;
  message?: string;
};

export async function getOrderFraudRisk(orderNumber: string) {
  return apiClient<ApiData<{ order_number: string; assessment: FraudRiskAssessment }>>({
    path: `/staff/orders/${encodeURIComponent(orderNumber)}/fraud-risk`,
  });
}

export async function reassessOrderFraudRisk(orderNumber: string) {
  return apiClient<ApiData<{ order_number: string; assessment: FraudRiskAssessment; auto_action: string }>>({
    path: `/staff/orders/${encodeURIComponent(orderNumber)}/fraud-risk/reassess`,
    method: "POST",
    body: {},
  });
}

export async function updateOrderFraudReview(
  orderNumber: string,
  body: { review_status: string; review_note?: string },
) {
  return apiClient<ApiData<{ order_number: string; assessment: FraudRiskAssessment; auto_action: string }>>({
    path: `/staff/orders/${encodeURIComponent(orderNumber)}/fraud-risk/review`,
    method: "PATCH",
    body,
  });
}

export async function getPackingSlip(orderNumber: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/orders/${orderNumber}/packing-slip`,
  });
}

export async function addOrderNote(orderNumber: string, note: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/orders/${orderNumber}/notes`,
    method: "POST",
    body: { note },
  });
}

export async function cancelOrder(orderNumber: string, reason?: string) {
  return apiClient<ApiData<StaffOrder>>({
    path: `/staff/orders/${orderNumber}/cancel`,
    method: "POST",
    body: { reason },
  });
}

export async function updatePaymentStatus(
  orderNumber: string,
  paymentStatus: string,
  note?: string,
) {
  return apiClient<ApiData<StaffOrder>>({
    path: `/staff/orders/${orderNumber}/payment-status`,
    method: "POST",
    body: { payment_status: paymentStatus, note },
  });
}

export async function allocateOrder(orderNumber: string, lines?: unknown[]) {
  return apiClient<ApiData<StaffOrder>>({
    path: `/staff/orders/${orderNumber}/allocate`,
    method: "POST",
    body: lines ? { lines } : {},
  });
}

export async function createPickTask(orderNumber: string) {
  return apiClient<ApiData<PickTask>>({
    path: `/staff/orders/${orderNumber}/pick-tasks`,
    method: "POST",
    body: {},
  });
}

export async function completePick(
  pickTaskId: number | string,
  picks: Array<{ pick_task_line_id: number; quantity_picked: number }>,
) {
  return apiClient<ApiData<PickTask>>({
    path: `/staff/orders/pick-tasks/${pickTaskId}/complete`,
    method: "POST",
    body: { picks },
  });
}

export async function packOrder(orderNumber: string, body: Record<string, unknown>) {
  return apiClient<ApiData<OrderShipment>>({
    path: `/staff/orders/${orderNumber}/pack`,
    method: "POST",
    body,
  });
}

export async function dispatchShipment(
  shipmentId: number | string,
  options?: { trackingNumber?: string; items?: unknown[] },
) {
  return apiClient<ApiData<OrderShipment>>({
    path: `/staff/orders/shipments/${shipmentId}/dispatch`,
    method: "POST",
    body: {
      ...(options?.items ? { items: options.items } : {}),
      ...(options?.trackingNumber ? { tracking_number: options.trackingNumber } : {}),
    },
  });
}

export async function deliverShipment(shipmentId: number | string, note?: string) {
  return apiClient<ApiData<OrderShipment>>({
    path: `/staff/orders/shipments/${shipmentId}/deliver`,
    method: "POST",
    body: note ? { note } : {},
  });
}

export async function registerShipment(shipmentId: number | string) {
  return apiClient<ApiData<OrderShipment>>({
    path: `/staff/shipments/${shipmentId}/register`,
    method: "POST",
    body: {},
  });
}

export async function syncShipmentTracking(shipmentId: number | string) {
  return apiClient<ApiData<OrderShipment>>({
    path: `/staff/shipments/${shipmentId}/sync-tracking`,
    method: "POST",
    body: {},
  });
}

export async function confirmOrder(orderNumber: string) {
  return apiClient<ApiData<StaffOrder>>({
    path: `/staff/orders/${orderNumber}/confirm`,
    method: "POST",
    body: {},
  });
}

export async function startPick(pickTaskId: number | string) {
  return apiClient<ApiData<PickTask>>({
    path: `/staff/orders/pick-tasks/${pickTaskId}/start`,
    method: "POST",
    body: {},
  });
}

export type CodCollection = {
  id: number;
  amount_due_minor: number;
  amount_collected_minor: number;
  collection_status: string;
  delivery_status?: string;
  collected_at?: string | null;
  courier_code?: string | null;
  collected_by?: number | null;
  currency_code?: string;
};

export async function getCodOrder(orderNumber: string) {
  return apiClient<ApiData<CodCollection>>({
    path: `/staff/cod/orders/${orderNumber}`,
  });
}

export async function collectCod(
  collectionId: number | string,
  amountMinor: number,
  courierCode?: string,
) {
  return apiClient<ApiData<CodCollection>>({
    path: `/staff/cod/collections/${collectionId}/collect`,
    method: "POST",
    body: {
      amount_minor: amountMinor,
      ...(courierCode ? { courier_code: courierCode } : {}),
    },
  });
}

export async function reverseCod(collectionId: number | string, reason: string) {
  return apiClient<ApiData<CodCollection>>({
    path: `/staff/cod/collections/${collectionId}/reverse`,
    method: "POST",
    body: { reason },
  });
}

export async function reconcilePaymentAttempt(attemptId: number | string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/payments/attempts/${attemptId}/reconcile`,
    method: "POST",
    body: {},
  });
}

export async function shipmentException(
  shipmentId: number | string,
  code: string,
  note?: string,
) {
  return apiClient<ApiData<OrderShipment>>({
    path: `/staff/orders/shipments/${shipmentId}/exception`,
    method: "POST",
    body: { code, note },
  });
}

export async function reverseAllocation(allocationId: number | string) {
  return apiClient<ApiData<FulfillmentAllocation>>({
    path: `/staff/orders/allocations/${allocationId}/reverse`,
    method: "POST",
    body: {},
  });
}

export async function createReturn(body: Record<string, unknown>) {
  return apiClient<ApiData<ProductReturn>>({
    path: "/returns",
    method: "POST",
    body,
  });
}

export async function getReturn(id: number | string) {
  return apiClient<ApiData<ProductReturn>>({ path: `/returns/${id}` });
}

export async function authorizeReturn(id: number | string) {
  return apiClient<ApiData<ProductReturn>>({
    path: `/staff/returns/${id}/authorize`,
    method: "POST",
    body: {},
  });
}

export async function receiveReturn(id: number | string) {
  return apiClient<ApiData<ProductReturn>>({
    path: `/staff/returns/${id}/receive`,
    method: "POST",
    body: {},
  });
}

export async function inspectReturn(
  id: number | string,
  inspections: Array<{ return_item_id?: number; result: string; notes?: string }>,
) {
  return apiClient<ApiData<ProductReturn>>({
    path: `/staff/returns/${id}/inspect`,
    method: "POST",
    body: { inspections },
  });
}

export async function restockDecision(id: number | string, decision: "restock" | "dispose") {
  return apiClient<ApiData<ProductReturn>>({
    path: `/staff/returns/${id}/restock-decision`,
    method: "POST",
    body: { decision },
  });
}

export async function approveRefund(id: number | string) {
  return apiClient<ApiData<ProductReturn>>({
    path: `/staff/returns/${id}/approve-refund`,
    method: "POST",
    body: {},
  });
}

export async function executeRefund(
  id: number | string,
  body?: { amount_minor?: number; idempotency_key?: string },
) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/returns/${id}/execute-refund`,
    method: "POST",
    body: body ?? {},
  });
}
