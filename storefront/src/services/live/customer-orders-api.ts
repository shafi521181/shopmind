import { apiClient } from "@/lib/api-client";

export type OrderPreview = {
  name: string | null;
  sku: string | null;
  quantity: number;
  image_url: string | null;
  image_alt: string | null;
};

export type CustomerOrderSummary = {
  order_number: string;
  placed_at: string | null;
  status: string;
  payment_status: string;
  fulfillment_status: string;
  shipping_status: string;
  currency_code: string;
  total_amount_minor: number;
  payment_method_code: string | null;
  preview: OrderPreview | null;
};

export type OrderPage<T> = {
  data: T[];
  meta?: { current_page?: number; last_page?: number; total?: number };
};

export type CustomerOrderDetail = {
  order_number: string;
  placed_at: string | null;
  status: string;
  payment_status: string;
  fulfillment_status: string;
  shipping_status: string;
  payment_method_code: string | null;
  currency_code: string;
  coupon_code: string | null;
  totals: {
    subtotal_amount_minor?: number;
    discount_amount_minor?: number;
    shipping_amount_minor?: number;
    tax_amount_minor?: number;
    total_amount_minor?: number;
  };
  shipping_address?: {
    name?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    area?: string;
    district?: string;
    division?: string;
    postal_code?: string;
  } | null;
  items?: Array<{
    id: number;
    sku?: string;
    name?: string;
    product_name?: string | null;
    variant_name?: string | null;
    quantity: number;
    quantity_shipped?: number;
    quantity_cancelled?: number;
    unit_price_amount_minor?: number;
    line_total_amount_minor?: number;
  }>;
  timeline?: Array<{ field?: string; to?: string; note?: string | null; changed_at?: string | null }>;
  payment_attempts?: Array<{ status?: string; method_code?: string; amount_minor?: number }>;
  shipments?: Array<{
    status?: string;
    carrier_code?: string | null;
    tracking_number?: string | null;
    tracking_url?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
    tracking_events?: Array<{ status_code?: string; description?: string; occurred_at?: string | null }>;
    events?: Array<{ status_code?: string; description?: string; occurred_at?: string | null }>;
  }>;
};

export type GuestTrackResult = {
  order_number: string;
  status: string;
  payment_status: string;
  fulfillment_status: string;
  shipping_status: string;
  payment_method_code?: string | null;
  currency_code?: string;
  placed_at?: string | null;
  totals?: CustomerOrderDetail["totals"];
  items?: Array<{ sku?: string; name?: string; quantity?: number }>;
  timeline?: CustomerOrderDetail["timeline"];
  shipments?: CustomerOrderDetail["shipments"];
};

export type CustomerReturn = {
  return_number: string;
  status: string;
  reason_code: string | null;
  customer_note: string | null;
  requested_at: string | null;
  order_number: string | null;
  items: Array<{ order_item_id: number; quantity: number }>;
  refunds: Array<{ status: string; amount_minor: number; currency_code: string; posted_at: string | null }>;
};

export function liveOrderSummary() {
  return apiClient<{ data: { total: number; pending: number; delivered: number } }>({
    path: "/customer/orders/summary",
  });
}

export function liveCustomerOrders(page = 1) {
  return apiClient<OrderPage<CustomerOrderSummary>>({
    path: `/customer/orders?page=${page}&per_page=10`,
  });
}

export function liveCustomerOrder(orderNumber: string) {
  return apiClient<{ data: CustomerOrderDetail }>({
    path: `/customer/orders/${encodeURIComponent(orderNumber)}`,
  });
}

export function liveTrackOrder(body: { order_number: string; access_token?: string; phone?: string }) {
  return apiClient<{ data: GuestTrackResult }>({
    path: "/orders/track",
    method: "POST",
    csrf: true,
    body,
  });
}

export function liveCustomerReturns() {
  return apiClient<OrderPage<CustomerReturn>>({ path: "/customer/returns" });
}

export function liveRequestReturn(body: {
  order_number: string;
  reason_code?: string;
  customer_note?: string;
  items: Array<{ order_item_id: number; quantity: number }>;
}) {
  return apiClient<{ data: { return_number?: string; status?: string } }>({
    path: "/returns",
    method: "POST",
    csrf: true,
    body,
  });
}
