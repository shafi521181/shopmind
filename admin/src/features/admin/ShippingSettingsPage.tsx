import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  createShippingZone,
  deleteShippingZone,
  fetchShippingSettings,
  previewShippingQuote,
  syncShippingZoneRates,
  updateShippingZone,
  upsertShippingMethod,
  type CourierReadinessReport,
  type ShippingMethodRow,
  type ShippingZone,
} from "@/services/shipping-settings";

function formatBdt(minor: number): string {
  return `৳${(minor / 100).toFixed(2)}`;
}

export function ShippingSettingsPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [methods, setMethods] = useState<ShippingMethodRow[]>([]);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [fallback, setFallback] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [zoneForm, setZoneForm] = useState({
    code: "",
    name: "",
    match_type: "division" as "division" | "district" | "wildcard",
    match_value: "",
    priority: "100",
    enabled: true,
  });

  const [rateDrafts, setRateDrafts] = useState<Record<number, { standard: string; express: string; standardOn: boolean; expressOn: boolean }>>({});

  const [previewDivision, setPreviewDivision] = useState("Dhaka");
  const [previewDistrict, setPreviewDistrict] = useState("Banani");
  const [previewResult, setPreviewResult] = useState<string>("");

  const load = useCallback(async (signal?: { cancelled: boolean }) => {
    setLoading(true);
    try {
      const res = await fetchShippingSettings();
      if (signal?.cancelled) return;
      const data = res.data;
      setMethods(data.methods);
      setZones(data.zones);
      setFallback(data.config_fallback_active);
      const drafts: typeof rateDrafts = {};
      for (const z of data.zones) {
        const std = z.rates?.find((r) => r.method_code === "standard");
        const exp = z.rates?.find((r) => r.method_code === "express");
        drafts[z.id] = {
          standard: String(std?.amount_minor ?? ""),
          express: String(exp?.amount_minor ?? ""),
          standardOn: std?.enabled ?? true,
          expressOn: exp?.enabled ?? true,
        };
      }
      setRateDrafts(drafts);
    } catch (e) {
      if (!signal?.cancelled) {
        pushToast({ tone: "error", title: "Failed to load shipping settings", description: errorMessage(e) });
      }
    } finally {
      if (!signal?.cancelled) setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    const signal = { cancelled: false };
    void load(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [load]);

  async function toggleMethod(m: ShippingMethodRow, enabled: boolean) {
    try {
      await upsertShippingMethod({
        code: m.code,
        label: m.label,
        enabled,
        sort_order: m.sort_order,
      });
      pushToast({ tone: "success", title: `${m.label} ${enabled ? "enabled" : "disabled"}` });
      await load();
    } catch (e) {
      pushToast({ tone: "error", title: "Method update failed", description: errorMessage(e) });
    }
  }

  async function createZone() {
    try {
      await createShippingZone({
        ...zoneForm,
        priority: Number(zoneForm.priority) || 100,
        match_value: zoneForm.match_type === "wildcard" ? "*" : zoneForm.match_value,
      });
      setZoneForm({
        code: "",
        name: "",
        match_type: "division",
        match_value: "",
        priority: "100",
        enabled: true,
      });
      pushToast({ tone: "success", title: "Zone created" });
      await load();
    } catch (e) {
      pushToast({ tone: "error", title: "Zone create failed", description: errorMessage(e) });
    }
  }

  async function saveRates(zone: ShippingZone) {
    const draft = rateDrafts[zone.id];
    if (!draft) return;
    const rates: Array<{ method_code: string; amount_minor: number; enabled: boolean }> = [];
    if (draft.standard !== "") {
      rates.push({
        method_code: "standard",
        amount_minor: Math.max(0, Math.round(Number(draft.standard))),
        enabled: draft.standardOn,
      });
    }
    if (draft.express !== "") {
      rates.push({
        method_code: "express",
        amount_minor: Math.max(0, Math.round(Number(draft.express))),
        enabled: draft.expressOn,
      });
    }
    if (rates.length === 0) {
      pushToast({ tone: "error", title: "Enter at least one rate amount (minor units)" });
      return;
    }
    try {
      await syncShippingZoneRates(zone.id, rates);
      pushToast({ tone: "success", title: `Rates saved for ${zone.name}` });
      await load();
    } catch (e) {
      pushToast({ tone: "error", title: "Rate save failed", description: errorMessage(e) });
    }
  }

  async function toggleZone(zone: ShippingZone, enabled: boolean) {
    try {
      await updateShippingZone(zone.id, {
        code: zone.code,
        name: zone.name,
        match_type: zone.match_type,
        match_value: zone.match_value,
        priority: zone.priority,
        enabled,
      });
      await load();
    } catch (e) {
      pushToast({ tone: "error", title: "Zone update failed", description: errorMessage(e) });
    }
  }

  async function runPreview() {
    try {
      const res = await previewShippingQuote({
        division: previewDivision,
        district: previewDistrict || undefined,
      });
      const d = res.data;
      const lines = (d.available_methods ?? [])
        .map((m) => `${m.code}: ${formatBdt(m.amount_minor)} (${m.source ?? "—"})`)
        .join(" · ");
      setPreviewResult(
        `Zone: ${d.matched_zone?.code ?? "none"} · Fallback: ${d.config_fallback_active ? "yes" : "no"} · ${lines || "no methods"}`,
      );
    } catch (e) {
      setPreviewResult(errorMessage(e));
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        crumbs={[
          { label: "Settings", to: "/admin/settings" },
          { label: "Shipping" },
        ]}
        title="Shipping Settings"
        description="Manage delivery methods, zones, and rates. Checkout always recalculates fees server-side."
      />
        description="Manage delivery methods, zones, and rates. Checkout always recalculates fees server-side. Courier credentials stay in server env only."
      />

      {courierReadiness ? (
        <section className="rounded-xl border border-border bg-surface p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold">Courier readiness</h2>
            <Badge tone="warn">LIVE_VERIFIED never auto-claimed</Badge>
            {courierReadiness.live_verified_claim ? null : <Badge tone="neutral">Mock / config only</Badge>}
          </div>
          <p className="text-xs text-muted">
            Default provider: <code>{courierReadiness.default_provider}</code>. Real bookings stay disabled until ops
            authorize LIVE_CALLS and complete a witnessed sandbox E2E.
          </p>
          <ul className="space-y-2">
            {courierReadiness.providers.map((p) => (
              <li key={p.code} className="rounded-lg border border-border/70 px-3 py-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{p.label}</span>
                  <Badge
                    tone={
                      p.readiness === "AUTHORIZED"
                        ? "success"
                        : p.readiness === "CONFIGURED"
                          ? "warn"
                          : "neutral"
                    }
                  >
                    {p.readiness}
                  </Badge>
                  {p.sandbox_mode ? <Badge tone="warn">Sandbox</Badge> : null}
                </div>
                <p className="mt-1 text-xs text-muted">
                  Credentials: {p.credentials_ready ? "present (server)" : "missing"}
                  {p.webhook_configured === false ? " · webhook unset" : ""}
                  {p.blockers.length ? ` · ${p.blockers.join(" · ")}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Methods</h2>
          <Badge tone={fallback ? "warn" : "success"}>
            {fallback ? "Config fee fallback active" : "Zone rates active"}
          </Badge>
        </div>
        <ul className="space-y-2">
          {methods.map((m) => (
            <li key={m.code} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 px-3 py-2">
              <div>
                <p className="font-medium">{m.label}</p>
                <p className="text-xs text-muted">
                  {m.code} · source {m.source}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={m.enabled ? "secondary" : "primary"}
                onClick={() => void toggleMethod(m, !m.enabled)}
              >
                {m.enabled ? "Disable" : "Enable"}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <h2 className="text-sm font-semibold">Add zone</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Input label="Code" value={zoneForm.code} onChange={(e) => setZoneForm((s) => ({ ...s, code: e.target.value }))} placeholder="dhaka-metro" />
          <Input label="Name" value={zoneForm.name} onChange={(e) => setZoneForm((s) => ({ ...s, name: e.target.value }))} placeholder="Dhaka Metro" />
          <Input label="Priority" value={zoneForm.priority} onChange={(e) => setZoneForm((s) => ({ ...s, priority: e.target.value }))} />
          <Select
            label="Match type"
            value={zoneForm.match_type}
            onChange={(e) =>
              setZoneForm((s) => ({
                ...s,
                match_type: e.target.value as "division" | "district" | "wildcard",
              }))
            }
          >
            <option value="division">Division</option>
            <option value="district">District</option>
            <option value="wildcard">Wildcard (*)</option>
          </Select>
          <Input
            label="Match value"
            value={zoneForm.match_type === "wildcard" ? "*" : zoneForm.match_value}
            disabled={zoneForm.match_type === "wildcard"}
            onChange={(e) => setZoneForm((s) => ({ ...s, match_value: e.target.value }))}
            placeholder="Dhaka"
          />
        </div>
        <Button type="button" onClick={() => void createZone()}>
          Create zone
        </Button>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold">Zones & rates</h2>
        {zones.length === 0 ? (
          <p className="text-sm text-muted">No zones yet — checkout uses config fees (standard/express).</p>
        ) : (
          zones.map((zone) => {
            const draft = rateDrafts[zone.id] ?? {
              standard: "",
              express: "",
              standardOn: true,
              expressOn: true,
            };
            return (
              <article key={zone.id} className="rounded-xl border border-border bg-surface p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {zone.name}{" "}
                      <span className="text-xs text-muted">({zone.code})</span>
                    </p>
                    <p className="text-xs text-muted">
                      {zone.match_type} = {zone.match_value} · priority {zone.priority}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" size="sm" variant="secondary" onClick={() => void toggleZone(zone, !zone.enabled)}>
                      {zone.enabled ? "Disable" : "Enable"}
                    </Button>
                    <Button type="button" size="sm" variant="danger" onClick={() => setDeleteId(zone.id)}>
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-2 rounded-lg border border-border/60 p-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={draft.standardOn}
                        onChange={(e) =>
                          setRateDrafts((s) => ({
                            ...s,
                            [zone.id]: { ...draft, standardOn: e.target.checked },
                          }))
                        }
                      />
                      Standard amount (minor)
                    </label>
                    <Input
                      value={draft.standard}
                      onChange={(e) =>
                        setRateDrafts((s) => ({
                          ...s,
                          [zone.id]: { ...draft, standard: e.target.value },
                        }))
                      }
                      placeholder="6000"
                    />
                  </div>
                  <div className="space-y-2 rounded-lg border border-border/60 p-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={draft.expressOn}
                        onChange={(e) =>
                          setRateDrafts((s) => ({
                            ...s,
                            [zone.id]: { ...draft, expressOn: e.target.checked },
                          }))
                        }
                      />
                      Express amount (minor)
                    </label>
                    <Input
                      value={draft.express}
                      onChange={(e) =>
                        setRateDrafts((s) => ({
                          ...s,
                          [zone.id]: { ...draft, express: e.target.value },
                        }))
                      }
                      placeholder="12000"
                    />
                  </div>
                </div>
                <Button type="button" size="sm" onClick={() => void saveRates(zone)}>
                  Save rates
                </Button>
              </article>
            );
          })
        )}
      </section>

      <section className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <h2 className="text-sm font-semibold">Quote preview</h2>
        <div className="grid gap-3 md:grid-cols-3">
          <Input label="Division" value={previewDivision} onChange={(e) => setPreviewDivision(e.target.value)} />
          <Input label="District" value={previewDistrict} onChange={(e) => setPreviewDistrict(e.target.value)} />
          <div className="flex items-end">
            <Button type="button" onClick={() => void runPreview()}>
              Preview
            </Button>
          </div>
        </div>
        {previewResult ? <p className="text-sm text-muted">{previewResult}</p> : null}
      </section>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete shipping zone?"
        message="Rates for this zone will be removed. Checkout will fall back to remaining zones or config fees."
        confirmLabel="Delete"
        danger
        onConfirm={() => {
          if (deleteId == null) return;
          void deleteShippingZone(deleteId)
            .then(async () => {
              pushToast({ tone: "success", title: "Zone deleted" });
              setDeleteId(null);
              await load();
            })
            .catch((e) => pushToast({ tone: "error", title: "Delete failed", description: errorMessage(e) }));
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
