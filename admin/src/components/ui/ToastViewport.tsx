export type ToastItem = {
  id: string;
  title: string;
  description?: string;
  tone?: "info" | "success" | "error";
};

export function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-[var(--z-toast)] flex w-full max-w-sm flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone =
          toast.tone === "success"
            ? "border-[var(--color-success)]"
            : toast.tone === "error"
              ? "border-[var(--color-error)]"
              : "border-[var(--color-ai-violet)]";
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-[var(--radius-md)] border-l-4 bg-white px-4 py-3 shadow-[var(--shadow-md)] ${tone}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{toast.title}</p>
                {toast.description ? (
                  <p className="mt-0.5 text-xs text-muted">{toast.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                className="text-xs text-muted"
                onClick={() => onDismiss(toast.id)}
              >
                Dismiss
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
