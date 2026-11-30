import { ApiError } from "@/services/api-client";

export function errorMessage(err: unknown, fallback = "Request failed"): string {
  if (err instanceof ApiError) {
    if (err.status === 409) {
      return err.message
        ? `${err.message} — concurrency conflict; reload and retry.`
        : "Concurrency conflict — reload and retry.";
    }
    if (err.status === 403) {
      return "Permission denied by backend RBAC.";
    }
    if (err.status === 422) {
      const payload = err.payload as { message?: string; errors?: Record<string, string[]> } | undefined;
      const first = payload?.errors ? Object.values(payload.errors)[0]?.[0] : undefined;
      return first ?? payload?.message ?? err.message ?? "Validation failed";
    }
    return err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
