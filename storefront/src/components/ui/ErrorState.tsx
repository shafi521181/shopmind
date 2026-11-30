import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function ErrorState({
  title = "Something went wrong",
  description,
  action,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-2xl border border-error/30 bg-[var(--color-error-soft)]/40 px-6 py-8",
        className,
      )}
    >
      <h3 className="text-[length:var(--text-headline-sm)] font-semibold text-error">{title}</h3>
      {description ? <p className="text-charcoal/80">{description}</p> : null}
      {action}
    </div>
  );
}
