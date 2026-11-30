import { useState, type ReactNode } from "react";

export function EditorCard({
  id,
  title,
  description,
  children,
  actions,
  collapsible = false,
  defaultOpen = true,
  issueCount = 0,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  issueCount?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const expanded = !collapsible || open || issueCount > 0;
  return (
    <section
      id={`section-${id}`}
      aria-labelledby={`section-${id}-title`}
      className={`surface-panel scroll-mt-24 ${issueCount > 0 ? "ring-1 ring-[var(--color-danger)]/50" : ""}`}
      data-testid={`editor-section-${id}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--color-border)] px-4 py-3">
        <div className="min-w-0">
          {collapsible ? (
            <button
              type="button"
              id={`section-${id}-title`}
              aria-expanded={expanded}
              aria-controls={`section-${id}-body`}
              className="flex items-center gap-2 text-left text-sm font-semibold"
              onClick={() => setOpen((v) => !v)}
            >
              <span aria-hidden className={`inline-block transition-transform ${expanded ? "rotate-90" : ""}`}>
                ▸
              </span>
              {title}
            </button>
          ) : (
            <h2 id={`section-${id}-title`} className="text-sm font-semibold">
              {title}
            </h2>
          )}
          {description ? <p className="mt-0.5 text-xs text-muted">{description}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          {issueCount > 0 ? (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
              {issueCount} issue{issueCount === 1 ? "" : "s"}
            </span>
          ) : null}
          {actions}
        </div>
      </header>
      {expanded ? (
        <div id={`section-${id}-body`} className="p-4">
          {children}
        </div>
      ) : null}
    </section>
  );
}
