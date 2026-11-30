import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 font-semibold transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        primary:
          "bg-ai-violet text-[#ffffff] shadow-[var(--shadow-soft)] hover:brightness-110",
        secondary:
          "bg-promo-orange text-[#ffffff] shadow-[var(--shadow-soft)] hover:brightness-105",
        soft: "bg-soft-violet text-ai-violet hover:bg-soft-violet/80",
        outline:
          "border border-border bg-white text-charcoal hover:bg-surface-low",
        ghost: "bg-transparent text-charcoal hover:bg-surface-low",
        inverse:
          "bg-white text-inverse hover:bg-warm-ivory shadow-[var(--shadow-md)]",
      },
      size: {
        sm: "h-9 px-4 text-[length:var(--text-label-md)] leading-[var(--leading-label-md)] rounded-full",
        md: "h-11 px-6 text-[length:var(--text-label-lg)] leading-[var(--leading-label-lg)] rounded-full",
        lg: "h-12 px-8 text-[length:var(--text-label-lg)] leading-[var(--leading-label-lg)] rounded-full",
        icon: "h-11 w-11 rounded-full p-0",
      },
      fullWidth: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      fullWidth: false,
    },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      loading = false,
      disabled,
      children,
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
          aria-hidden
        />
      ) : null}
      {children}
    </button>
  ),
);

Button.displayName = "Button";

export { buttonVariants };
