import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
};

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, id, label, ...props }, ref) => {
    const inputId = id ?? props.name;
    return (
      <label
        htmlFor={inputId}
        className={cn("inline-flex min-h-11 cursor-pointer items-center gap-3 text-[length:var(--text-body-md)]", className)}
      >
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          className="h-5 w-5 rounded border-border text-ai-violet focus:ring-ai-violet/30"
          {...props}
        />
        <span>{label}</span>
      </label>
    );
  },
);

Checkbox.displayName = "Checkbox";
