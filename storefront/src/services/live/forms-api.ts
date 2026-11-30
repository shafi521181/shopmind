import { apiClient, type ApiData } from "@/lib/api-client";

export async function liveSubmitCmsForm(
  key: string,
  payload: Record<string, unknown>,
  sourcePage?: string,
) {
  return apiClient<ApiData<{ id: number; status: string }>>({
    path: `/cms/forms/${encodeURIComponent(key)}/submit`,
    method: "POST",
    csrf: true,
    body: {
      payload,
      source_page: sourcePage ?? null,
    },
  });
}
