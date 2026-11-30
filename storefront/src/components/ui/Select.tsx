import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { className, id, label, error, options, placeholder, required, ...props },
    ref,
  ) => {
    const inputId = id ?? props.name;
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label ? (
          <label htmlFor={inputId} className="text-[length:var(--text-label-md)] font-semibold">
            {label}
            {required ? <span className="text-error"> *</span> : null}
          </label>
        ) : null}
        <select
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          className={cn(
            "min-h-11 w-full appearance-none rounded-lg border border-border bg-white px-4 py-2.5 text-[length:var(--text-body-md)] shadow-[var(--shadow-soft)] focus:outline-none focus:ring-2 focus:ring-ai-violet/20 disabled:opacity-60",
            error && "border-error",
            className,
          )}
          {...props}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
        {error ? (
          <p className="text-[length:var(--text-label-md)] text-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);

Select.displayName = "Select";
