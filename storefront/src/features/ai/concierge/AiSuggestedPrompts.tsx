export function AiSuggestedPrompts({
  prompts,
  disabled,
  onSelect,
}: {
  prompts: readonly string[];
  disabled?: boolean;
  onSelect: (prompt: string) => void;
}) {
  if (prompts.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 pl-8">
      <span className="font-label-sm text-[10px] uppercase tracking-wider text-on-surface-variant">
        Suggested prompts
      </span>
      <div className="flex flex-col gap-1.5">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={disabled}
            className="group flex items-center justify-between rounded-lg bg-surface-container-lowest px-space-md py-1.5 text-left font-label-md text-label-md text-primary shadow-sm transition-colors hover:bg-primary-fixed/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            onClick={() => onSelect(prompt)}
          >
            <span className="truncate">{prompt}</span>
            <span className="material-symbols-outlined ml-1 shrink-0 text-[14px] text-outline group-hover:text-primary" aria-hidden>
              arrow_forward
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
