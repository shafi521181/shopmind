import { apiClient, ensureCsrfCookie, type ApiData } from "@/lib/api-client";

export type LiveAuthUser = {
  id: number;
  name: string;
  email: string;
  type?: string;
  status?: string;
};

export async function liveLogin(
  email: string,
  password: string,
  extra?: { remember?: boolean; portal?: "customer" | "staff" },
) {
  await ensureCsrfCookie();
  return apiClient<ApiData<LiveAuthUser>>({
    path: "/auth/login",
    method: "POST",
    csrf: true,
    body: {
      email,
      password,
      remember: extra?.remember ?? false,
      portal: extra?.portal ?? "customer",
    },
  });
}

export async function liveRegister(body: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}) {
  await ensureCsrfCookie();
  return apiClient<ApiData<LiveAuthUser>>({
    path: "/auth/register",
    method: "POST",
    csrf: true,
    body,
  });
}

export async function liveMe() {
  return apiClient<ApiData<LiveAuthUser>>({ path: "/auth/user" });
}

export async function liveLogout() {
  return apiClient<{ message?: string }>({
    path: "/auth/logout",
    method: "POST",
    csrf: true,
  });
}
