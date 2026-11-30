import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { fetchFxSettings, refreshFxRates, type FxSettingsOverview } from "@/services/fx-settings";

export function FxSettingsPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState<FxSettingsOverview | null>(null);

  const load = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true);
      try {
        const res = await fetchFxSettings();
        if (signal?.cancelled) return;
        setOverview(res.data);
      } catch (e) {
        if (!signal?.cancelled) {
          pushToast({ tone: "error", title: "Failed to load FX settings", description: errorMessage(e) });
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

  async function onRefresh() {
    setBusy(true);
    try {
      const res = await refreshFxRates();
      setOverview(res.data);
      pushToast({
        tone: "success",
        title: "Mock rates refreshed",
        description: res.data.message ?? "Display-only. Settlement remains BDT.",
      });
    } catch (e) {
      pushToast({ tone: "error", title: "Refresh failed", description: errorMessage(e) });
    } finally {
      setBusy(false);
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
    <div className="space-y-6" data-testid="fx-settings-page">
      <PageHeader
        crumbs={[
          { label: "Settings", to: "/admin/settings" },
          { label: "Currency & FX" },
        ]}
        title="Currency & FX"
        description="Display currencies only. Checkout, payments, refunds and accounting stay in BDT. Live FX accuracy is UNVERIFIED."
      />

      {overview ? (
        <>
          <section className="surface-panel space-y-3 p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{overview.settlement_currency} settlement</Badge>
              <Badge>{overview.accuracy_status}</Badge>
              <Badge>{overview.provider}</Badge>
              {overview.display_only ? <Badge>display-only</Badge> : null}
            </div>
            <p className="text-muted">{overview.warning}</p>
            <ul className="list-inside list-disc text-muted">
              <li>Payment currency unchanged: {String(overview.payment_currency_unchanged)}</li>
              <li>Live calls authorized: {String(overview.live_calls_authorized)}</li>
              <li>Live provider wired: {String(overview.live_provider_wired)}</li>
              <li>Credentials exposed in UI: {String(overview.credentials_exposed)}</li>
              <li>Rounding: {overview.rounding}</li>
            </ul>
            <Button disabled={busy} onClick={() => void onRefresh()}>
              Refresh mock rates
            </Button>
          </section>

          <section className="surface-panel overflow-x-auto p-4">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Rates</h2>
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted">
                <tr>
                  <th className="py-2">Pair</th>
                  <th>Rate</th>
                  <th>Source</th>
                  <th>Fresh</th>
                  <th>Effective</th>
                  <th>Expires</th>
                </tr>
              </thead>
              <tbody>
                {overview.rates.map((row) => (
                  <tr key={`${row.base_currency}-${row.quote_currency}`} className="border-t border-[var(--color-border)]">
                    <td className="py-2 font-mono text-xs">
                      {row.base_currency}/{row.quote_currency}
                    </td>
                    <td>{row.rate ?? "—"}</td>
                    <td>{row.source ?? "—"}</td>
                    <td>{row.fresh ? "yes" : "no"}</td>
                    <td className="text-xs text-muted">
                      {row.effective_at ? new Date(row.effective_at).toLocaleString() : "—"}
                    </td>
                    <td className="text-xs text-muted">
                      {row.expires_at ? new Date(row.expires_at).toLocaleString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      ) : null}
    </div>
  );
}
