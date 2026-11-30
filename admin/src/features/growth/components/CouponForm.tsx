import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { toMinor } from "@/lib/api-list";
import type { Campaign, Coupon } from "@/services/marketing";

export type CouponFormPayload = {
  code: string;
  campaign_id: number | null;
  discount_type: string;
  discount_value: number;
  min_subtotal_amount_minor: number | null;
  max_discount_amount_minor: number | null;
  max_redemptions: number | null;
  max_redemptions_per_user: number | null;
  starts_at: string | null;
  ends_at: string | null;
  stackable: boolean;
  requires_approval?: boolean;
  channels: Array<"web" | "pos">;
};

function initialChannels(coupon?: Coupon | null): Array<"web" | "pos"> {
  const raw = (coupon?.eligibility as { channels?: unknown } | null | undefined)?.channels;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.filter((c): c is "web" | "pos" => c === "web" || c === "pos");
  }
  return ["web"];
}

export function CouponForm({
  mode,
  initial,
  campaigns,
  busy = false,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initial?: Coupon | null;
  campaigns: Campaign[];
  busy?: boolean;
  onSubmit: (payload: CouponFormPayload) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [campaignId, setCampaignId] = useState(
    initial?.campaign_id ? String(initial.campaign_id) : "",
  );
  const [discountType, setDiscountType] = useState(initial?.discount_type ?? "percent_off");
  const [discountValue, setDiscountValue] = useState(
    initial
      ? initial.discount_type === "fixed_off"
        ? String((initial.discount_value ?? 0) / 100)
        : String(initial.discount_value ?? 10)
      : "10",
  );
  const [minSubtotalMajor, setMinSubtotalMajor] = useState(
    initial?.min_subtotal_amount_minor != null ? String(initial.min_subtotal_amount_minor / 100) : "",
  );
  const [maxDiscountMajor, setMaxDiscountMajor] = useState(
    initial?.max_discount_amount_minor != null ? String(initial.max_discount_amount_minor / 100) : "",
  );
  const [maxRedemptions, setMaxRedemptions] = useState(
    initial?.max_redemptions != null ? String(initial.max_redemptions) : "",
  );
  const [maxPerUser, setMaxPerUser] = useState(
    initial?.max_redemptions_per_user != null ? String(initial.max_redemptions_per_user) : "",
  );
  const [startsAt, setStartsAt] = useState(initial?.starts_at ? initial.starts_at.slice(0, 16) : "");
  const [endsAt, setEndsAt] = useState(initial?.ends_at ? initial.ends_at.slice(0, 16) : "");
  const [stackable, setStackable] = useState(Boolean(initial?.stackable));
  const [requiresApproval, setRequiresApproval] = useState(true);
  const [channels, setChannels] = useState<Array<"web" | "pos">>(() => initialChannels(initial));
  const [error, setError] = useState<string | null>(null);

  const toggleChannel = (channel: "web" | "pos", on: boolean) =>
    setChannels((prev) => (on ? [...new Set([...prev, channel])] : prev.filter((c) => c !== channel)));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) {
      setError("Coupon code is required.");
      return;
    }
    const rawVal = Number(discountValue);
    if (!Number.isFinite(rawVal) || rawVal <= 0) {
      setError("Discount value must be greater than zero.");
      return;
    }
    if (channels.length === 0) {
      setError("Select at least one sales channel.");
      return;
    }
    setError(null);
    await onSubmit({
      code: code.trim().toUpperCase(),
      campaign_id: campaignId ? Number(campaignId) : null,
      discount_type: discountType,
      discount_value: discountType === "fixed_off" ? toMinor(discountValue) : Math.round(rawVal),
      min_subtotal_amount_minor: minSubtotalMajor ? toMinor(minSubtotalMajor) : null,
      max_discount_amount_minor: maxDiscountMajor ? toMinor(maxDiscountMajor) : null,
      max_redemptions: maxRedemptions ? Number(maxRedemptions) : null,
      max_redemptions_per_user: maxPerUser ? Number(maxPerUser) : null,
      starts_at: startsAt || null,
      ends_at: endsAt || null,
      stackable,
      channels,
      ...(mode === "create" ? { requires_approval: requiresApproval } : {}),
    });
  }

  return (
    <form className="space-y-3" onSubmit={(e) => void handleSubmit(e)}>
      {error ? (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
      <Input
        label="Code *"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <Select
          label="Discount type *"
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value)}
        >
          <option value="percent_off">Percent (%)</option>
          <option value="fixed_off">Fixed off (BDT)</option>
        </Select>
        <Input
          label={discountType === "fixed_off" ? "Discount amount (BDT) *" : "Discount percent (%) *"}
          type="number"
          step={discountType === "fixed_off" ? "0.01" : "1"}
          min="1"
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
        />
      </div>
      <Select label="Campaign" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
        <option value="">Standalone</option>
        {campaigns.map((c) => (
          <option key={c.id} value={String(c.id)}>
            {c.name}
          </option>
        ))}
      </Select>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          label="Min subtotal (BDT)"
          type="number"
          step="0.01"
          value={minSubtotalMajor}
          onChange={(e) => setMinSubtotalMajor(e.target.value)}
        />
        <Input
          label="Max discount (BDT)"
          type="number"
          step="0.01"
          value={maxDiscountMajor}
          onChange={(e) => setMaxDiscountMajor(e.target.value)}
        />
        <Input
          label="Max redemptions"
          type="number"
          value={maxRedemptions}
          onChange={(e) => setMaxRedemptions(e.target.value)}
        />
        <Input
          label="Max per user"
          type="number"
          value={maxPerUser}
          onChange={(e) => setMaxPerUser(e.target.value)}
        />
        <Input
          label="Starts at"
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
        />
        <Input
          label="Ends at"
          type="datetime-local"
          value={endsAt}
          onChange={(e) => setEndsAt(e.target.value)}
        />
      </div>
      <fieldset className="flex flex-wrap items-center gap-4 text-sm">
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Valid at</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={channels.includes("web")} onChange={(e) => toggleChannel("web", e.target.checked)} />
          Online store
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={channels.includes("pos")} onChange={(e) => toggleChannel("pos", e.target.checked)} />
          In-store POS
        </label>
      </fieldset>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={stackable}
            onChange={(e) => setStackable(e.target.checked)}
          />
          Stackable with campaigns
        </label>
        {mode === "create" ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={requiresApproval}
              onChange={(e) => setRequiresApproval(e.target.checked)}
            />
            Requires approval
          </label>
        ) : null}
      </div>
      <div className="flex gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={busy || !code.trim()}>
          {mode === "create" ? "Create coupon" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
