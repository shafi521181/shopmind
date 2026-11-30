import { useId, useState } from "react";

/** Free-text chips input (Enter or comma adds, Backspace on empty removes last). */
export function TagInput({
  label,
  value,
  onChange,
  placeholder = "Type and press Enter",
  max,
  maxLength = 50,
  hint,
  suggestions = [],
}: {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  max?: number;
  maxLength?: number;
  hint?: string;
  suggestions?: string[];
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const atMax = max != null && value.length >= max;

  function add(raw: string) {
    const parts = raw
      .split(",")
      .map((p) => p.trim().slice(0, maxLength))
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) {
      if (max != null && next.length >= max) break;
      if (!next.some((t) => t.toLowerCase() === p.toLowerCase())) next.push(p);
    }
    onChange(next);
    setDraft("");
  }

  const remainingSuggestions = suggestions.filter(
    (s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()) && (!draft || s.toLowerCase().includes(draft.toLowerCase())),
  );

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-2 py-1.5 focus-within:border-[var(--color-primary)]">
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-low)] px-2 py-0.5 text-xs font-medium">
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              className="text-muted hover:text-[var(--color-danger)]"
              onClick={() => onChange(value.filter((t) => t !== tag))}
            >
              ×
            </button>
          </span>
        ))}
        <input
          id={id}
          className="min-w-[8rem] flex-1 border-0 bg-transparent py-0.5 text-sm outline-none"
          placeholder={atMax ? "Limit reached" : placeholder}
          disabled={atMax}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => draft.trim() && add(draft)}
        />
      </div>
      {remainingSuggestions.length > 0 && !atMax ? (
        <div className="flex flex-wrap gap-1">
          {remainingSuggestions.slice(0, 12).map((s) => (
            <button
              key={s}
              type="button"
              className="rounded-full border border-dashed border-[var(--color-border)] px-2 py-0.5 text-xs text-muted hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              onClick={() => add(s)}
            >
              + {s}
            </button>
          ))}
        </div>
      ) : null}
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
