import { apiClient, type ApiData } from "@/services/api-client";

export type Review = {
  id: number;
  product_id: number;
  user_id?: number | null;
  rating: number;
  title?: string | null;
  body?: string | null;
  status: string;
  created_at?: string;
};

export async function listReviews(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<Review[]>>({
    path: `/staff/reviews${qs ? `?${qs}` : ""}`,
  });
}

export async function getReview(id: number | string) {
  return apiClient<ApiData<{ review: Review; moderation_events: unknown[] }>>({
    path: `/staff/reviews/${id}`,
  });
}

export async function moderateReview(id: number | string, status: string, note?: string) {
  return apiClient<ApiData<{ review: Review }>>({
    path: `/staff/reviews/${id}/moderate`,
    method: "POST",
    body: { status, note },
  });
}

export async function reviewAnalytics() {
  return apiClient<ApiData<{ by_status: Record<string, number>; total: number; note?: string }>>({
    path: "/staff/reviews/analytics",
  });
}
