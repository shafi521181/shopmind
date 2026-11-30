import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  fetchPaymentSettings,
  updatePaymentSettings,
  type PaymentMethodStatus,
  type PaymentSettingsOverview,
} from "@/services/payment-settings";

export function PaymentSettingsPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [overview, setOverview] = useState<PaymentSettingsOverview | null>(null);

  const load = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true);
      try {
        const res = await fetchPaymentSettings();
        if (signal?.cancelled) return;
        setOverview(res.data);
      } catch (e) {
        if (!signal?.cancelled) {
          pushToast({ tone: "error", title: "Failed to load payment settings", description: errorMessage(e) });
        }
      } finally {
        if (!signal?.cancelled) setLoading(false);
      }
    },
    [pushToast],
  );

  useEffect(() => {
    const signal = { cancelled: false };
    void load(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [load]);

  async function toggle(method: PaymentMethodStatus, enabled: boolean) {
    if (enabled && !method.can_enable) {
      pushToast({
        tone: "error",
        title: `Cannot enable ${method.label}`,
        description: "Required server credentials are missing. Configure env secrets — never paste them here.",
      });
      return;
    }
    setSaving(method.code);
    try {
      const res = await updatePaymentSettings({ [method.code]: enabled } as Record<"cod" | "sslcommerz" | "bkash", boolean>);
      setOverview(res.data);
      pushToast({ tone: "success", title: `${method.label} ${enabled ? "enabled" : "disabled"}` });
    } catch (e) {
      pushToast({ tone: "error", title: "Update failed", description: errorMessage(e) });
    } finally {
      setSaving(null);
    }
  }

  if (loading && !overview) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        crumbs={[
          { label: "Settings", to: "/admin/settings" },
          { label: "Payments" },
        ]}
        title="Payment Settings"
        description="Enable checkout methods and review provider readiness. Credentials stay in server env only — this page never shows or stores secrets."
      />

      {overview ? (
        <div className="surface-panel space-y-3 p-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted">Default provider:</span>
            <code>{overview.default_provider}</code>
            {overview.sandbox_default ? <Badge tone="warn">Sandbox default</Badge> : <Badge tone="danger">Live default</Badge>}
          </div>
          <p className="text-muted">{overview.secrets_note}</p>
          <p className="text-xs text-muted">
            Admin cannot mark orders paid from this screen. Online capture still requires verified gateway confirmation.
          </p>
        </div>
      ) : null}

      <div className="space-y-3">
        {(overview?.methods ?? []).map((m) => (
          <div key={m.code} className="surface-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium">{m.label}</h3>
                <Badge tone={m.enabled ? "success" : "neutral"}>{m.enabled ? "Enabled" : "Disabled"}</Badge>
                {m.sandbox_mode && m.type === "online" ? <Badge tone="warn">{m.test_mode_label ?? "SANDBOX"}</Badge> : null}
              </div>
              <p className="text-xs text-muted">
                {m.type === "offline" ? "Offline / COD accounting" : "Online gateway"} · Credentials:{" "}
                {m.credentials_ready ? "ready (server)" : "missing"}
                {m.blockers.length ? ` · blockers: ${m.blockers.join(", ")}` : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                disabled={saving === m.code || m.enabled}
                onClick={() => void toggle(m, true)}
                variant="secondary"
              >
                Enable
              </Button>
              <Button disabled={saving === m.code || !m.enabled} onClick={() => void toggle(m, false)} variant="ghost">
                Disable
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
