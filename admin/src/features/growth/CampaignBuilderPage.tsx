import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  addCampaignRule,
  createCampaign,
  getCampaign,
  updateCampaign,
  type Campaign,
} from "@/services/marketing";

export function CampaignBuilderPage() {
  const [params] = useSearchParams();
  const existingId = params.get("id");
  const isFlashPreset = params.get("flash") === "1";
  const { pushToast } = useUi();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [form, setForm] = useState({
    name: "",
    summary: "",
    starts_at: "",
    ends_at: "",
    is_flash_sale: isFlashPreset,
    allow_coupon_stacking: false,
    requires_consent: true,
  });
  const [ruleType, setRuleType] = useState("percent_off");
  const [ruleValue, setRuleValue] = useState("10");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!existingId) return;
    void getCampaign(existingId)
      .then((res) => {
        setCampaign(res.data);
        const elig = (res.data.eligibility ?? {}) as Record<string, unknown>;
        setForm({
          name: res.data.name,
          summary: res.data.summary ?? "",
          starts_at: res.data.starts_at?.slice(0, 16) ?? "",
          ends_at: res.data.ends_at?.slice(0, 16) ?? "",
          is_flash_sale: Boolean(res.data.is_flash_sale),
          allow_coupon_stacking: Boolean(res.data.allow_coupon_stacking),
          requires_consent: Boolean(elig.requires_marketing_consent),
        });
      })
      .catch((err) =>
        pushToast({ title: "Campaign load failed", description: errorMessage(err), tone: "error" }),
      );
  }, [existingId, pushToast]);

  function buildPayload() {
    return {
      name: form.name,
      summary: form.summary || null,
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
      is_flash_sale: form.is_flash_sale,
      allow_coupon_stacking: form.allow_coupon_stacking,
      eligibility: form.requires_consent
        ? { requires_marketing_consent: true, purpose: "marketing_email" }
        : { requires_marketing_consent: false },
    };
  }

  async function create() {
    setBusy(true);
    try {
      const res = await createCampaign(buildPayload());
      setCampaign(res.data);
      pushToast({
        title: "Campaign draft created",
        description: "Consent gate and stacking rules saved.",
        tone: "success",
      });
    } catch (err) {
      pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function addRule() {
    if (!campaign) return;
    setBusy(true);
    try {
      const config =
        ruleType === "percent_off"
          ? { percent: Number(ruleValue) }
          : ruleType === "fixed_off"
            ? { amount_minor: Math.round(Number(ruleValue) * 100) }
            : { enabled: true };
      await addCampaignRule(campaign.id, { type: ruleType, config, priority: 100 });
      const refreshed = await getCampaign(campaign.id);
      setCampaign(refreshed.data);
      pushToast({ title: "Rule added", tone: "success" });
    } catch (err) {
      pushToast({ title: "Rule failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Campaigns", to: "/growth/promotions" },
          { label: "Builder" },
        ]}
        title="Campaign builder"
        description="Create and edit drafts with explicit rules. Consistent fields across Create & Edit."
        actions={campaign ? <StatusBadge status={campaign.status} /> : null}
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <Input
          label="Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <Input
          label="Summary"
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
        />
        <Input
          label="Starts at"
          type="datetime-local"
          value={form.starts_at}
          onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
        />
        <Input
          label="Ends at"
          type="datetime-local"
          value={form.ends_at}
          onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_flash_sale}
            onChange={(e) => setForm({ ...form, is_flash_sale: e.target.checked })}
          />
          Flash sale
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.allow_coupon_stacking}
            onChange={(e) => setForm({ ...form, allow_coupon_stacking: e.target.checked })}
          />
          Allow coupon stacking
        </label>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input
            type="checkbox"
            checked={form.requires_consent}
            onChange={(e) => setForm({ ...form, requires_consent: e.target.checked })}
          />
          Require marketing consent
        </label>
        <div className="md:col-span-2">
          {!campaign ? (
            <Button disabled={busy || !form.name} onClick={() => void create()}>
              Create draft
            </Button>
          ) : (
            <Button
              disabled={busy || !form.name}
              onClick={() =>
                void (async () => {
                  setBusy(true);
                  try {
                    const res = await updateCampaign(campaign.id, buildPayload());
                    setCampaign(res.data);
                    pushToast({ title: "Campaign saved", tone: "success" });
                  } catch (err) {
                    pushToast({ title: "Update failed", description: errorMessage(err), tone: "error" });
                  } finally {
                    setBusy(false);
                  }
                })()
              }
            >
              Save changes
            </Button>
          )}
        </div>
      </div>
      {campaign ? (
        <div className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            Rules for #{campaign.id}
          </h2>
          <ul className="text-sm">
            {(campaign.rules ?? []).map((r) => (
              <li key={r.id}>
                {r.type} · priority {r.priority} · {JSON.stringify(r.config)}
              </li>
            ))}
          </ul>
          <div className="grid gap-3 md:grid-cols-3">
            <Select label="Rule type" value={ruleType} onChange={(e) => setRuleType(e.target.value)}>
              <option value="percent_off">Percent off</option>
              <option value="fixed_off">Fixed off (BDT)</option>
              <option value="free_shipping">Free shipping</option>
              <option value="bogo">BOGO</option>
            </Select>
            <Input
              label="Value"
              value={ruleValue}
              onChange={(e) => setRuleValue(e.target.value)}
              hint={ruleType === "fixed_off" ? "Major BDT units" : "Percent or flag"}
            />
            <div className="flex items-end">
              <Button className="w-full" disabled={busy} onClick={() => void addRule()}>
                Add rule
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
