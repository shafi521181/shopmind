"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function ListingSearchField({
  value,
  onSubmit,
}: {
  value?: string;
  onSubmit: (q: string) => void;
}) {
  const [draft, setDraft] = useState(value ?? "");

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  return (
    <form
      role="search"
      className="flex w-full max-w-md items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(draft.trim());
      }}
    >
      <Input
        id="listing-search"
        name="listing-search"
        aria-label="Search within listing"
        className="rounded-full"
        value={draft}
        placeholder="Search in results…"
        onChange={(e) => setDraft(e.target.value)}
      />
      <Button type="submit" size="md" className="shrink-0">
        Search
      </Button>
    </form>
  );
}
