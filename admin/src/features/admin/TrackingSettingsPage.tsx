import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  fetchTrackingSettings,
  updateTrackingSettings,
  type TrackingChannelStatus,
  type TrackingSettingsOverview,
} from "@/services/tracking-settings";

export function TrackingSettingsPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [overview, setOverview] = useState<TrackingSettingsOverview | null>(null);

  const load = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true);
      try {
        const res = await fetchTrackingSettings();
        if (signal?.cancelled) return;
        setOverview(res.data);
      } catch (e) {
        if (!signal?.cancelled) {
          pushToast({ tone: "error", title: "Failed to load tracking settings", description: errorMessage(e) });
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

  async function toggle(channel: TrackingChannelStatus, enabled: boolean) {
    setSaving(channel.code);
    try {
      const res = await updateTrackingSettings({ [channel.code]: enabled });
      setOverview(res.data);
      pushToast({ tone: "success", title: `${channel.label} ${enabled ? "enabled" : "disabled"}` });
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
          { label: "Tracking" },
        ]}
        title="GA4 & Meta tracking"
        description="Consent-aware measurement readiness. Secrets never appear here."
      />

      {overview ? (
        <>
          <div className="surface-panel space-y-2 p-4 text-sm">
            <p className="flex flex-wrap items-center gap-2">
              Configured transport:{" "}
              <Badge tone={overview.transport_is_mock ? "warn" : "success"}>
                {overview.transport}
              </Badge>
              {overview.effective_transport ? (
                <>
                  Effective: <Badge>{overview.effective_transport}</Badge>
                </>
              ) : null}
              {overview.readiness_state ? (
                <Badge
                  tone={
                    overview.readiness_state === "AUTHORIZED"
                      ? "success"
                      : overview.readiness_state === "CONFIGURED"
                        ? "warn"
                        : "neutral"
                  }
                >
                  {overview.readiness_state}
                </Badge>
              ) : null}
              {overview.accuracy_status ? <Badge>{overview.accuracy_status}</Badge> : null}
              <Badge tone="warn">LIVE_VERIFIED never auto-claimed</Badge>
            </p>
            <p className="text-muted">
              Live authorized: {String(overview.live_calls_authorized ?? false)} · Live verified:{" "}
              {String(overview.live_verified ?? false)}
            </p>
            <p className="text-muted">{overview.secrets_note}</p>
            <p className="text-muted">
              Purchase rules — COD: {overview.purchase_rules.cod}; online: {overview.purchase_rules.online}
            </p>
            {overview.blockers?.length ? (
              <p className="text-xs text-muted">Blockers: {overview.blockers.slice(0, 3).join(" · ")}</p>
            ) : null}
          </div>

          <ul className="space-y-3">
            {overview.channels.map((ch) => (
              <li key={ch.code} className="surface-panel flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{ch.label}</p>
                  <p className="text-sm text-muted">
                    State: {(ch.state ?? "mocked").replace(/_/g, " ")} · Readiness:{" "}
                    {ch.readiness.replace(/_/g, " ")}
                    {ch.credentials_ready ? " · credentials present" : " · credentials missing"}
                  </p>
                </div>
                <Button
                  disabled={saving === ch.code}
                  onClick={() => void toggle(ch, !ch.enabled)}
                >
                  {ch.enabled ? "Disable" : "Enable"}
                </Button>
              </li>
            ))}
          </ul>

          <div className="surface-panel space-y-2 p-4 text-sm">
            <p className="font-semibold">Credential env names (values never shown)</p>
            <ul className="list-disc pl-5 text-muted">
              {overview.credential_env_names.map((name) => (
                <li key={name}>
                  <code>{name}</code>
                </li>
              ))}
            </ul>
            <p className="font-semibold pt-2">Live verification checklist</p>
            <ol className="list-decimal space-y-1 pl-5 text-muted">
              {overview.live_verification_steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </>
      ) : null}
    </div>
  );
}
