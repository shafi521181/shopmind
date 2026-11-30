import { apiClient, type ApiData } from "@/lib/api-client";

export type PaymentMethodOption = {
  code: "cod" | "sslcommerz" | "bkash";
  label: string;
  type: "offline" | "online";
  available: boolean;
  provider_configured?: boolean;
  uses_sandbox?: boolean;
};

export type PaymentMethodsResponse = {
  default_provider: string;
  sandbox_default: boolean;
  methods: PaymentMethodOption[];
};

export type PaymentInitiateResponse = {
  attempt_ref: string;
  provider: string;
  status: string;
  is_sandbox: boolean;
  redirect_url: string | null;
  mode_label?: string | null;
  warning?: string | null;
};

const ALLOWED_GATEWAY_HOSTS = [
  "sandbox.sslcommerz.com",
  "securepay.sslcommerz.com",
  "tokenized.sandbox.bka.sh",
  "tokenized.pay.bka.sh",
];

function isSandboxPayPath(pathname: string): boolean {
  return pathname === "/checkout/sandbox-pay" || pathname.startsWith("/checkout/sandbox-pay/");
}

/** Only allow http(s) redirects to known gateway hosts or storefront sandbox-pay UI. */
export function isSafePaymentRedirect(url: string, storefrontOrigin?: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_GATEWAY_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))) {
      return true;
    }
    if (!isSandboxPayPath(parsed.pathname)) {
      return false;
    }
    if (storefrontOrigin) {
      return parsed.origin === new URL(storefrontOrigin).origin;
    }
    if (typeof window !== "undefined") {
      return parsed.origin === window.location.origin;
    }
    // Unit tests without window: allow local sandbox-pay paths only.
    return host === "localhost" || host === "127.0.0.1";
  } catch {
    return false;
  }
}

export function mapPaymentReturnState(raw: string | null | undefined): "pending" | "success" | "failed" | "cancelled" {
  const value = (raw ?? "pending").toLowerCase();
  if (["success", "succeeded", "captured", "paid"].includes(value)) return "success";
  if (["fail", "failed"].includes(value)) return "failed";
  if (["cancel", "cancelled"].includes(value)) return "cancelled";
  return "pending";
}

export async function livePaymentMethods() {
  return apiClient<ApiData<PaymentMethodsResponse>>({
    path: "/payments/methods",
  });
}

export async function liveInitiatePayment(
  orderNumber: string,
  body: {
    provider?: string;
    idempotency_key: string;
    guest_access_token?: string | null;
    simulate?: string;
  },
) {
  return apiClient<ApiData<PaymentInitiateResponse>>({
    path: `/orders/${encodeURIComponent(orderNumber)}/payments/initiate`,
    method: "POST",
    csrf: true,
    body,
  });
}

export async function liveCompleteSandboxPayment(
  attemptRef: string,
  body: { result: "success" | "fail" | "cancel" | "pending"; guest_access_token?: string | null },
) {
  return apiClient<
    ApiData<{
      attempt_ref: string;
      status: string;
      payment_status: string;
      is_sandbox: boolean;
      warning?: string;
    }>
  >({
    path: `/payments/sandbox/${encodeURIComponent(attemptRef)}/complete`,
    method: "POST",
    csrf: true,
    body,
  });
}
