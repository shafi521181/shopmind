"use client";

import { Button, type ButtonProps } from "@/components/ui/Button";
import { formatMoney } from "@/lib/format-money";
import type { Money } from "@/types/commerce";

export function AddToCartButton({
  price,
  loading,
  disabled,
  onClick,
  ...props
}: {
  price?: Money;
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
} & Omit<ButtonProps, "children" | "onClick">) {
  return (
    <Button
      variant="primary"
      fullWidth
      loading={loading}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {price ? `Add to Bag — ${formatMoney(price)}` : "Add to Bag"}
    </Button>
  );
}
