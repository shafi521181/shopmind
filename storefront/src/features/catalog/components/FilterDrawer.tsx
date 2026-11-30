"use client";

import { Drawer } from "@/components/ui/Drawer";
import type { FilterFacet, ListingQuery } from "@/types/catalog";
import { ListingFilters } from "./ListingFilters";

export function FilterDrawer({
  open,
  onClose,
  query,
  facets,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  query: ListingQuery;
  facets: FilterFacet[];
  onChange: (patch: Partial<ListingQuery>) => void;
}) {
  return (
    <Drawer open={open} onClose={onClose} title="Filters" side="left">
      <ListingFilters
        query={query}
        facets={facets}
        onChange={(patch) => {
          onChange(patch);
        }}
      />
    </Drawer>
  );
}
