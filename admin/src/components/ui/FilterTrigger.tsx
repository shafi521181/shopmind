import type { ButtonHTMLAttributes } from "react";
import { IconFilter } from "@/components/admin/icons";
import { Button } from "@/components/ui/Button";

export function FilterTrigger({
  activeCount = 0,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { activeCount?: number; className?: string }) {
  return (
    <Button variant="secondary" className={className} {...props}>
      <IconFilter className="h-4 w-4" />
      Filter
      {activeCount > 0 ? (
        <span className="rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-1.5 text-[11px] font-bold text-[var(--color-primary)]">
          {activeCount}
        </span>
      ) : null}
    </Button>
  );
}
