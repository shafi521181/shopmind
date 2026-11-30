"use client";

import { useEffect, useState } from "react";
import { apiClient, ApiError, type ApiData } from "@/lib/api-client";

export type SuggestionPrice = {
  amount_minor: number;
  formatted: string;
  compare_at_formatted: string | null;
  compare_at_amount_minor: number | null;
};

export type SearchSuggestionGroups = {
  queries: { label: string; q: string; url: string }[];
  products: {
    id: number;
    name: string;
    slug: string;
    url: string;
    image_url: string | null;
    price: SuggestionPrice;
    brand: { name: string; slug: string } | null;
  }[];
  brands: { id: number; name: string; slug: string; url: string }[];
  categories: { id: number; name: string; slug: string; url: string }[];
};

export type SearchSuggestions = {
  query: string;
  groups: SearchSuggestionGroups;
};

export type SuggestionStatus = "idle" | "loading" | "ready" | "error";

const EMPTY: SearchSuggestions = {
  query: "",
  groups: { queries: [], products: [], brands: [], categories: [] },
};

export function useSearchSuggestions(query: string, enabled: boolean) {
  const [status, setStatus] = useState<SuggestionStatus>("idle");
  const [data, setData] = useState<SearchSuggestions>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = query.trim();
    if (!enabled || q.length < 2) {
      setStatus("idle");
      setData(EMPTY);
      setError(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setStatus("loading");
      apiClient<ApiData<SearchSuggestions>>({
        path: `/catalog/search/suggestions?q=${encodeURIComponent(q)}`,
        signal: controller.signal,
      })
        .then((res) => {
          if (controller.signal.aborted) return;
          setData(res.data);
          setError(null);
          setStatus("ready");
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setData(EMPTY);
          setStatus("error");
          setError(
            err instanceof ApiError && err.status === 429
              ? "Search suggestions are busy. Try again in a moment."
              : "Suggestions are unavailable right now.",
          );
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, enabled]);

  return { status, data, error };
}
