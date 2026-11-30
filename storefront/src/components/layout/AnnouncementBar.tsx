import Link from "next/link";
import type { ReactNode } from "react";
import type { AnnouncementContent } from "@/config/navigation";
import { cn } from "@/lib/cn";

export function AnnouncementBar({
  content,
  actions,
  className,
}: {
  content: AnnouncementContent;
  /** Right-side controls (e.g. locale/currency) — same row as the message */
  actions?: ReactNode;
  className?: string;
}) {
  if (!content.enabled && !actions) return null;

  return (
    <div
      className={cn(
        "bg-inverse text-[var(--color-inverse-fg)]",
        className,
      )}
      data-cms-id={content.enabled ? content.id : undefined}
    >
      <div className="container-shop flex items-center justify-between gap-3 py-1.5 text-[length:var(--text-label-sm)]">
        {content.enabled ? (
          <p className="min-w-0 flex-1 truncate font-medium leading-snug">
            {content.message}
            {content.href && content.hrefLabel ? (
              <>
                {" "}
                <Link
                  href={content.href}
                  className="font-semibold text-soft-violet underline-offset-2 hover:underline"
                >
                  {content.hrefLabel}
                </Link>
              </>
            ) : null}
          </p>
        ) : (
          <span className="flex-1" />
        )}
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
    </div>
  );
}
