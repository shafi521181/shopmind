export function AiErrorState({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start justify-between gap-2 rounded-lg border border-error bg-surface-container-lowest px-space-sm py-1.5 font-label-sm text-label-sm text-error">
      <p>{message}</p>
      <button
        type="button"
        className="shrink-0 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        onClick={onDismiss}
      >
        Dismiss
      </button>
    </div>
  );
}
