import type { InputHTMLAttributes } from "react";

export function Input({
  label,
  hint,
  error,
  className = "",
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
}) {
  const inputId = id ?? props.name;
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${className}`}>
      {label ? <span className="font-medium">{label}</span> : null}
      <input
        id={inputId}
        className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2 text-[var(--color-charcoal)] placeholder:text-[var(--color-gray)]"
        {...props}
      />
      {error ? (
        <span className="text-xs text-[var(--color-error)]">{error}</span>
      ) : hint ? (
        <span className="text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}
