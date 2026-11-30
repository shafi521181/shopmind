import Link from "next/link";
import { cn } from "@/lib/cn";
import { Sparkles } from "@/components/icons";

export function BrandLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-1.5 focus-visible:outline-none",
        className,
      )}
    >
      <span
        className={cn(
          "typo-editorial font-semibold tracking-[-0.02em] text-charcoal",
          compact
            ? "text-[length:var(--text-headline-sm)]"
            : "text-[1.25rem] leading-none md:text-[1.35rem]",
        )}
      >
        ShopMind
      </span>
      <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-fixed px-1.5 py-0.5 text-[length:var(--text-label-sm)] font-bold tracking-wide text-primary">
        <Sparkles className="h-3 w-3" strokeWidth={1.75} aria-hidden />
        AI
      </span>
      <span className="sr-only">ShopMind AI home</span>
    </Link>
  );
}
