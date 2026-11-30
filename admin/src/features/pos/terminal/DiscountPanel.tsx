import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatMinor } from "@/lib/money";
import type { PosCart } from "@/services/pos";
import { parseBdtToMinor } from "./posUtils";

export function DiscountPanel({
  cart,
  disabled,
  onApplyCoupon,
  onRemoveCoupon,
  onApplyManual,
  onRemoveManual,
}: {
  cart: PosCart;
  disabled?: boolean;
  onApplyCoupon: (code: string) => Promise<boolean>;
  onRemoveCoupon: () => Promise<void>;
  onApplyManual: (body: { type: "fixed" | "percent"; value: number; reason: string }) => Promise<boolean>;
  onRemoveManual: () => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [type, setType] = useState<"fixed" | "percent">("percent");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const canManual = cart.permissions.manual_discount;
  const maxPct = cart.permissions.max_manual_discount_bps / 100;
  const empty = cart.lines.length === 0;

  const submitManual = async () => {
    setLocalError(null);
    let parsed: number | null;
    if (type === "percent") {
      const pct = Number(value);
      parsed = Number.isFinite(pct) && pct > 0 ? Math.round(pct * 100) : null;
      if (parsed != null && parsed > cart.permissions.max_manual_discount_bps) {
        setLocalError(`Maximum manual discount is ${maxPct}%.`);
        return;
      }
    } else {
      parsed = parseBdtToMinor(value);
    }
    if (!parsed || parsed <= 0) {
      setLocalError("Enter a positive amount.");
      return;
    }
    if (!reason.trim()) {
      setLocalError("A reason is required for audit.");
      return;
    }
    const ok = await onApplyManual({ type, value: parsed, reason: reason.trim() });
    if (ok) {
      setManualOpen(false);
      setValue("");
      setReason("");
    }
  };

  return (
    <div className="space-y-2">
      {cart.coupon_code ? (
        <div className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-3 py-1.5 text-sm">
          <span>
            Coupon <strong>{cart.coupon_code}</strong> · −{formatMinor(cart.coupon_discount_amount_minor)}
          </span>
          <Button size="sm" variant="ghost" disabled={disabled} onClick={() => void onRemoveCoupon()}>
            Remove
          </Button>
        </div>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim()) return;
            void onApplyCoupon(code.trim()).then((ok) => {
              if (ok) setCode("");
            });
          }}
        >
          <label htmlFor="pos-coupon" className="sr-only">
            Coupon code
          </label>
          <input
            id="pos-coupon"
            value={code}
            disabled={disabled || empty}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Coupon code"
            className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2.5 py-1.5 text-sm uppercase"
          />
          <Button size="sm" variant="secondary" type="submit" disabled={disabled || empty || !code.trim()}>
            Apply
          </Button>
        </form>
      )}

      {cart.manual_discount ? (
        <div className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] px-3 py-1.5 text-sm">
          <span className="min-w-0 truncate" title={cart.manual_discount.reason ?? undefined}>
            Store discount{" "}
            {cart.manual_discount.type === "percent"
              ? `${cart.manual_discount.value / 100}%`
              : formatMinor(cart.manual_discount.value)}{" "}
            · −{formatMinor(cart.manual_discount_amount_minor)}
          </span>
          {canManual ? (
            <Button size="sm" variant="ghost" disabled={disabled} onClick={() => void onRemoveManual()}>
              Remove
            </Button>
          ) : null}
        </div>
      ) : canManual ? (
        manualOpen ? (
          <div className="space-y-2 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2">
            <div className="flex gap-2">
              <select
                aria-label="Discount type"
                value={type}
                onChange={(e) => setType(e.target.value as "fixed" | "percent")}
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-2 py-1.5 text-sm"
              >
                <option value="percent">Percent %</option>
                <option value="fixed">Fixed ৳</option>
              </select>
              <input
                aria-label="Discount value"
                inputMode="decimal"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={type === "percent" ? `Up to ${maxPct}` : "Amount in BDT"}
                className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] px-2.5 py-1.5 text-sm"
              />
            </div>
            <input
              aria-label="Discount reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (required, audited)"
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] px-2.5 py-1.5 text-sm"
            />
            {localError ? <p className="text-xs text-[var(--color-danger)]">{localError}</p> : null}
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setManualOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" disabled={disabled} onClick={() => void submitManual()}>
                Apply discount
              </Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="ghost" disabled={disabled || empty} onClick={() => setManualOpen(true)}>
            + Manager discount (max {maxPct}%)
          </Button>
        )
      ) : null}
    </div>
  );
}
