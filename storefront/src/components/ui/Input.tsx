import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
  pill?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    { className, id, label, hint, error, pill = false, required, ...props },
    ref,
  ) => {
    const inputId = id ?? props.name;
    const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

    return (
      <div className="flex w-full flex-col gap-1.5">
        {label ? (
          <label
            htmlFor={inputId}
            className="text-[length:var(--text-label-md)] font-semibold text-charcoal"
          >
            {label}
            {required ? <span className="text-error"> *</span> : null}
          </label>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "w-full border bg-white px-4 py-2.5 text-[length:var(--text-body-md)] text-charcoal shadow-[var(--shadow-soft)] placeholder:text-outline transition",
            pill ? "rounded-full" : "rounded-lg",
            error
              ? "border-error focus:ring-error/30"
              : "border-border focus:ring-ai-violet/20",
            "focus:outline-none focus:ring-2",
            "disabled:cursor-not-allowed disabled:bg-surface-low disabled:opacity-60",
            "min-h-11",
            className,
          )}
          {...props}
        />
        {error ? (
          <p id={`${inputId}-error`} className="text-[length:var(--text-label-md)] text-error" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={`${inputId}-hint`} className="text-[length:var(--text-label-md)] text-gray">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";
