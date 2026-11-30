import { apiClient, type ApiData } from "@/lib/api-client";

export type KbArticle = {
  id: number | string;
  title: string;
  slug: string;
  excerpt?: string | null;
  body?: string | null;
  tags?: string[] | null;
};

export async function searchKnowledgeBase(query = ""): Promise<KbArticle[]> {
  const qs = new URLSearchParams();
  if (query.trim()) qs.set("q", query.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiClient<ApiData<KbArticle[]>>({
    path: `/kb/search${suffix}`,
    cache: "no-store",
  });
  return Array.isArray(res.data) ? res.data : [];
}
