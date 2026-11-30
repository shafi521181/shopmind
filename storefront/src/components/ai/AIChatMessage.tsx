import { cn } from "@/lib/cn";

export function AIChatMessage({
  role,
  content,
  timestamp,
  className,
}: {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: string;
  className?: string;
}) {
  const isUser = role === "user";

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-1",
        isUser ? "items-end pl-8" : "items-start pr-4",
        className,
      )}
    >
      <div
        className={cn(
          "max-w-full rounded-2xl px-4 py-3 text-[length:var(--text-body-md)] shadow-[var(--shadow-soft)]",
          isUser && "rounded-tr-sm bg-inverse text-[var(--color-inverse-fg)]",
          role === "assistant" && "rounded-tl-sm bg-surface-low text-charcoal",
          role === "system" && "rounded-xl border border-border bg-white text-gray",
        )}
      >
        <p className="whitespace-pre-wrap leading-relaxed">{content}</p>
      </div>
      {timestamp ? (
        <span className="px-1 text-[length:var(--text-label-sm)] text-outline">{timestamp}</span>
      ) : null}
    </div>
  );
}
