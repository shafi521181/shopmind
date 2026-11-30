import { apiClient, type ApiData } from "@/services/api-client";

export type PaymentMethodStatus = {
  code: "cod" | "sslcommerz" | "bkash" | string;
  label: string;
  type: "offline" | "online" | string;
  enabled: boolean;
  credentials_ready: boolean;
  can_enable: boolean;
  sandbox_mode: boolean;
  test_mode_label: string | null;
  blockers: string[];
};

export type PaymentSettingsOverview = {
  default_provider: string;
  sandbox_default: boolean;
  sandbox_mode_label: string;
  secrets_note: string;
  methods: PaymentMethodStatus[];
};

export async function fetchPaymentSettings() {
  return apiClient<ApiData<PaymentSettingsOverview>>({ path: "/staff/payments/settings" });
}

export async function updatePaymentSettings(methods: Partial<Record<"cod" | "sslcommerz" | "bkash", boolean>>) {
  return apiClient<ApiData<PaymentSettingsOverview>>({
    path: "/staff/payments/settings",
    method: "PUT",
    body: { methods },
  });
}
