"use client";

import { Button } from "@/components/ui/Button";

export function CompareButton({
  active = false,
  onToggle,
  disabled,
}: {
  active?: boolean;
  onToggle?: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={active ? "soft" : "outline"}
      size="sm"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={active}
    >
      {active ? "In compare" : "Compare"}
    </Button>
  );
}
