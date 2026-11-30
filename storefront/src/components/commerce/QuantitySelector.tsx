"use client";

import { IconButton } from "@/components/ui/IconButton";
import { cn } from "@/lib/cn";

export function QuantitySelector({
  value,
  min = 1,
  max = 99,
  onChange,
  className,
  disabled,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-white p-1",
        className,
      )}
    >
      <IconButton
        label="Decrease quantity"
        size="sm"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        −
      </IconButton>
      <span className="min-w-8 text-center text-[length:var(--text-label-lg)] font-semibold" aria-live="polite">
        {value}
      </span>
      <IconButton
        label="Increase quantity"
        size="sm"
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        +
      </IconButton>
    </div>
  );
}
