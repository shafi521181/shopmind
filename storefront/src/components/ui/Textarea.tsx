import { forwardRef, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, id, label, error, required, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <div className="flex w-full flex-col gap-1.5">
        {label ? (
          <label htmlFor={inputId} className="text-[length:var(--text-label-md)] font-semibold">
            {label}
            {required ? <span className="text-error"> *</span> : null}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          className={cn(
            "min-h-28 w-full rounded-xl border border-border bg-white px-4 py-3 text-[length:var(--text-body-md)] shadow-[var(--shadow-soft)] placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-ai-violet/20 disabled:opacity-60",
            error && "border-error",
            className,
          )}
          {...props}
        />
        {error ? (
          <p className="text-[length:var(--text-label-md)] text-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
