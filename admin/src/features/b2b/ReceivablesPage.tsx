import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatMinor } from "@/lib/money";
import { fetchReceivables } from "@/services/b2b";

export function ReceivablesPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canView = hasPermission("finance.view");
  const [loading, setLoading] = useState(canView);
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    void fetchReceivables()
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) pushToast({ title: "Receivables load failed", description: errorMessage(err), tone: "error" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canView, pushToast]);

  const entries = Object.entries(data ?? {}).filter(([, v]) => typeof v !== "object");

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "B2B", to: "/customers/b2b" }, { label: "Receivables" }]}
        title="B2B receivables overview"
        description="Corporate accounts receivable balances and overdue totals from finance reports."
      />
      {!canView ? (
        <p className="text-sm text-muted">
          Receivables come from the finance receivables report, which requires the finance.view permission.
        </p>
      ) : loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading receivables…" />
        </div>
      ) : entries.length === 0 ? (
        <p className="surface-panel p-4 text-sm text-muted">No corporate receivables posted yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {entries.map(([k, v]) => (
            <KpiCard
              key={k}
              label={k.replace(/_/g, " ")}
              value={
                k.includes("amount") || k.includes("minor") || k.includes("balance") || k.includes("due")
                  ? formatMinor(Number(v ?? 0))
                  : formatCount(Number(v ?? 0))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
