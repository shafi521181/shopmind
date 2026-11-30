import { apiClient, ensureCsrfCookie, type ApiData } from "@/services/api-client";
import type { AdminUser } from "@/types/auth";

export async function loginStaff(email: string, password: string, remember = true) {
  await ensureCsrfCookie();
  return apiClient<ApiData<AdminUser>>({
    path: "/auth/login",
    method: "POST",
    body: { email, password, remember, portal: "staff" },
  });
}

export async function fetchCurrentUser() {
  return apiClient<ApiData<AdminUser>>({ path: "/auth/user" });
}

export async function logoutStaff() {
  await ensureCsrfCookie();
  return apiClient<{ message?: string }>({ path: "/auth/logout", method: "POST" });
}
