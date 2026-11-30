export function FormSection({
  title,
  description,
  children,
  columns = 2,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  columns?: 1 | 2;
}) {
  return (
    <section className="surface-panel space-y-4 p-4 md:p-5">
      <header>
        <h2 className="text-sm font-semibold uppercase tracking-[0.06em] text-muted">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </header>
      <div className={`grid gap-3 ${columns === 2 ? "md:grid-cols-2" : ""}`}>{children}</div>
    </section>
  );
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 text-sm ${className}`}>
      <label htmlFor={htmlFor} className="font-medium text-[var(--color-text-primary)]">
        {label}
        {required ? (
          <span className="ml-0.5 text-[var(--color-danger)]" aria-hidden>
            *
          </span>
        ) : null}
        {required ? <span className="sr-only"> (required)</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p className="text-xs font-medium text-[var(--color-danger)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function StickyFormActions({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 border-t border-[var(--color-border)] bg-[var(--color-canvas)]/95 px-1 py-3 backdrop-blur">
      <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  );
}

export function UnsavedChangesBanner({
  dirty,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  onSave?: () => void;
  onDiscard?: () => void;
}) {
  if (!dirty) return null;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-warning)]/40 bg-[var(--color-warning-soft)] px-3 py-2 text-sm"
      role="status"
    >
      <span className="font-medium text-[var(--color-warning)]">You have unsaved changes.</span>
      <div className="flex gap-2">
        {onDiscard ? (
          <button type="button" className="text-sm font-semibold underline" onClick={onDiscard}>
            Discard
          </button>
        ) : null}
        {onSave ? (
          <button
            type="button"
            className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white"
            onClick={onSave}
          >
            Save
          </button>
        ) : null}
      </div>
    </div>
  );
}
