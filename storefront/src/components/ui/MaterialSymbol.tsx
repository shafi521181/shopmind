import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * Material Symbols via CSS content (data-ms) — no ligature text nodes.
 * Axe label-content-name-mismatch treats ligature strings as "visible text"
 * even when aria-hidden, which breaks aria-labelled icon buttons.
 */
export function MaterialSymbol({
  name,
  className,
  style,
  decorative = true,
  filled = false,
}: {
  name: string;
  className?: string;
  style?: CSSProperties;
  /** When true (default), icon is excluded from the accessibility tree. */
  decorative?: boolean;
  filled?: boolean;
}) {
  return (
    <span
      className={cn(
        filled ? "material-symbols-filled" : "material-symbols-outlined",
        className,
      )}
      style={style}
      data-ms={name}
      aria-hidden={decorative ? true : undefined}
    />
  );
}
