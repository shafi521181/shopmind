import { apiClient, type ApiData } from "@/lib/api-client";

export type CheckoutSessionContract = {
  checkout_token?: string;
  token?: string;
  status?: string;
  order?: {
    order_number?: string;
    payment_status?: string;
    status?: string;
  };
  payment?: {
    status?: string;
    redirect_url?: string | null;
    provider?: string;
  };
};

export async function liveQuoteShipping(body: Record<string, unknown>) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: "/checkout/shipping-quote",
    method: "POST",
    csrf: true,
    withCartToken: true,
    body,
  });
}

export async function liveStartCheckout(body: Record<string, unknown>) {
  return apiClient<ApiData<CheckoutSessionContract>>({
    path: "/checkout/sessions",
    method: "POST",
    csrf: true,
    withCartToken: true,
    body,
  });
}

export async function liveShowCheckout(token: string) {
  return apiClient<ApiData<CheckoutSessionContract>>({
    path: `/checkout/sessions/${encodeURIComponent(token)}`,
    withCartToken: true,
  });
}

export async function liveSubmitCheckout(
  token: string,
  body: { idempotency_key: string; payment_method?: string },
) {
  return apiClient<ApiData<CheckoutSessionContract>>({
    path: `/checkout/sessions/${encodeURIComponent(token)}/submit`,
    method: "POST",
    csrf: true,
    withCartToken: true,
    body,
  });
}
