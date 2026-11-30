import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[length:var(--text-label-sm)] font-semibold uppercase tracking-wide",
  {
    variants: {
      variant: {
        neutral: "bg-surface-high text-muted",
        ai: "bg-soft-violet text-ai-violet",
        promo: "bg-promo-orange/15 text-promo-ink",
        success: "bg-[var(--color-success-soft)] text-success",
        error: "bg-[var(--color-error-soft)] text-error",
        inverse: "bg-inverse/80 text-[#ffffff] backdrop-blur-sm",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export type BadgeProps = HTMLAttributes<HTMLSpanElement> &
  VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
