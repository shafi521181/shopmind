import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center",
        className,
      )}
    >
      <h3 className="text-[length:var(--text-headline-sm)] font-semibold text-charcoal">{title}</h3>
      {description ? <p className="max-w-md text-gray">{description}</p> : null}
      {action}
    </div>
  );
}
