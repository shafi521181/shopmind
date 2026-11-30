import { apiClient, type ApiData } from "@/lib/api-client";

export type ReviewSummaryStatus =
  | "ready"
  | "insufficient"
  | "pending"
  | "stale"
  | "failed"
  | "disabled";

export type ProductReviewSummary = {
  product_id: number;
  product_slug: string;
  status: ReviewSummaryStatus;
  message: string | null;
  source_review_count: number;
  min_reviews: number;
  overall_sentiment: string | null;
  average_rating: number | null;
  summary_text: string | null;
  positives: string[];
  complaints: string[];
  is_ai_generated: boolean;
  label: string | null;
  provider: string | null;
  model: string | null;
  summary_version: string | null;
  generated_at: string | null;
};

export async function fetchProductReviewSummary(
  slug: string,
  signal?: AbortSignal,
): Promise<ProductReviewSummary | null> {
  try {
    const res = await apiClient<ApiData<ProductReviewSummary>>({
      path: `/catalog/products/${encodeURIComponent(slug)}/review-summary`,
      signal,
    });
    return res.data;
  } catch {
    return null;
  }
}
