import type { InputHTMLAttributes } from "react";
import { IconSearch } from "@/components/admin/icons";

export function SearchInput({
  label,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; className?: string }) {
  const id = props.id ?? props.name ?? "search-input";
  return (
    <label className={`flex min-w-[12rem] flex-1 flex-col gap-1.5 text-sm ${className}`}>
      {label ? <span className="font-medium text-[var(--color-text-primary)]">{label}</span> : null}
      <span className="relative block">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--color-text-secondary)]">
          <IconSearch className="h-4 w-4" />
        </span>
        <input
          id={id}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white py-2 pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] admin-transition focus:border-[var(--color-primary)]"
          {...props}
        />
      </span>
    </label>
  );
}
