import type { SelectHTMLAttributes } from "react";

export function Select({
  label,
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm ${className}`}>
      {label ? <span className="font-medium">{label}</span> : null}
      <select
        className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3 py-2"
        {...props}
      >
        {children}
      </select>
    </label>
  );
}
