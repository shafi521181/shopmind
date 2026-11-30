"use client";

import { IconButton } from "@/components/ui/IconButton";
import { Heart } from "@/components/icons";
import { cn } from "@/lib/cn";

export function WishlistButton({
  active = false,
  onToggle,
  className,
}: {
  active?: boolean;
  onToggle?: () => void;
  className?: string;
}) {
  return (
    <IconButton
      label={active ? "Remove from wishlist" : "Add to wishlist"}
      className={cn(active && "text-error", className)}
      onClick={onToggle}
    >
      <Heart
        className="h-[18px] w-[18px]"
        strokeWidth={1.6}
        fill={active ? "currentColor" : "none"}
        aria-hidden
      />
    </IconButton>
  );
}
