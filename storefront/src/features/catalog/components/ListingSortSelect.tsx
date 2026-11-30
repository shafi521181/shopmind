"use client";

import type { ListingSort } from "@/types/catalog";
import { Select } from "@/components/ui/Select";

const OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "newest", label: "Newest" },
  { value: "best_selling", label: "Featured" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

export function ListingSortSelect({
  value,
  onChange,
}: {
  value: ListingSort;
  onChange: (sort: ListingSort) => void;
}) {
  return (
    <Select
      label="Sort"
      name="listing-sort"
      className="rounded-full"
      value={value}
      options={OPTIONS}
      onChange={(e) => onChange(e.target.value as ListingSort)}
    />
  );
}
