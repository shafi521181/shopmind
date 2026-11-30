import Link from "next/link";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";

export function AIEntryPoint({
  href = "/ai",
  label = "Ask ShopMind AI",
  className,
  variant = "chip",
}: {
  href?: string;
  label?: string;
  className?: string;
  variant?: "chip" | "button" | "link";
}) {
  if (variant === "link") {
    return (
      <Link
        href={href}
        className={cn(
          "inline-flex items-center gap-1 text-[length:var(--text-label-lg)] font-semibold text-ai-violet hover:underline",
          className,
        )}
      >
        <Badge variant="ai">AI</Badge>
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full bg-soft-violet px-4 text-[length:var(--text-label-md)] font-semibold text-ai-violet shadow-[var(--shadow-soft)] transition hover:brightness-95",
        variant === "button" && "bg-ai-violet text-[#ffffff] shadow-[var(--shadow-ai)] hover:brightness-110",
        className,
      )}
    >
      <span aria-hidden>✦</span>
      {label}
    </Link>
  );
}
