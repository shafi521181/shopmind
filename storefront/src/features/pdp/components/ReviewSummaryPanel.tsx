"use client";

import { useEffect, useState } from "react";
import {
  fetchProductReviewSummary,
  type ProductReviewSummary,
} from "@/services/live/review-summary-api";

export function ReviewSummaryPanel({ productSlug }: { productSlug: string }) {
  const [summary, setSummary] = useState<ProductReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchProductReviewSummary(productSlug, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSummary(data);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [productSlug]);

  if (loading) {
    return (
      <div
        className="rounded-xl border border-border bg-surface-container-low/40 p-4 text-[length:var(--text-body-md)] text-outline"
        data-testid="review-summary-loading"
      >
        Loading review summary…
      </div>
    );
  }

  if (!summary || summary.status === "disabled") {
    return null;
  }

  if (summary.status === "insufficient") {
    return (
      <div
        className="rounded-xl border border-border bg-surface-container-low/40 p-4"
        data-testid="review-summary-insufficient"
      >
        <p className="text-[length:var(--text-label-md)] font-semibold text-charcoal">
          Review summary
        </p>
        <p className="mt-1 text-[length:var(--text-body-md)] text-gray">
          Not enough reviews to summarize
        </p>
        <p className="mt-1 text-[length:var(--text-label-sm)] text-outline">
          {summary.source_review_count} approved · needs {summary.min_reviews}
        </p>
      </div>
    );
  }

  if (summary.status === "failed") {
    return (
      <div
        className="rounded-xl border border-border bg-surface-container-low/40 p-4"
        data-testid="review-summary-failed"
      >
        <p className="text-[length:var(--text-label-md)] font-semibold text-charcoal">
          Review summary
        </p>
        <p className="mt-1 text-[length:var(--text-body-md)] text-gray">
          {summary.message || "Review summary is temporarily unavailable."}
        </p>
      </div>
    );
  }

  if (summary.status === "pending" && !summary.summary_text) {
    return (
      <div
        className="rounded-xl border border-border bg-surface-container-low/40 p-4"
        data-testid="review-summary-pending"
      >
        <p className="text-[length:var(--text-label-md)] font-semibold text-charcoal">
          Review summary
        </p>
        <p className="mt-1 text-[length:var(--text-body-md)] text-gray">
          {summary.message || "Review summary is generating."}
        </p>
      </div>
    );
  }

  if (!summary.summary_text) {
    return null;
  }

  return (
    <div
      className="space-y-3 rounded-xl border border-border bg-primary-fixed/15 p-4"
      data-testid="review-summary-ready"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[length:var(--text-label-md)] font-semibold text-primary">
          AI review summary
        </p>
        {summary.is_ai_generated && summary.label ? (
          <span className="rounded-full bg-white px-2 py-0.5 text-[length:var(--text-label-sm)] text-outline">
            {summary.label}
          </span>
        ) : null}
      </div>
      <p className="text-[length:var(--text-body-md)] leading-relaxed text-gray">
        {summary.summary_text}
      </p>
      <p className="text-[length:var(--text-label-sm)] text-outline">
        Sentiment: {summary.overall_sentiment ?? "n/a"}
        {summary.average_rating != null ? ` · Avg ${summary.average_rating.toFixed(1)}/5` : ""}
        {` · ${summary.source_review_count} approved reviews`}
      </p>
      {summary.positives.length ? (
        <div>
          <p className="text-[length:var(--text-label-sm)] font-semibold text-charcoal">
            Recurring positives
          </p>
          <ul className="mt-1 list-disc pl-5 text-[length:var(--text-body-md)] text-gray">
            {summary.positives.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {summary.complaints.length ? (
        <div>
          <p className="text-[length:var(--text-label-sm)] font-semibold text-charcoal">
            Recurring complaints
          </p>
          <ul className="mt-1 list-disc pl-5 text-[length:var(--text-body-md)] text-gray">
            {summary.complaints.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
