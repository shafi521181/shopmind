import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import {
  fetchLiabilities,
  fetchPaymentsReport,
  fetchProfitability,
  fetchReceivablesSummary,
  listApprovals,
  listExceptions,
} from "@/services/finance";

export function FinanceDashboardPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<Record<string, unknown> | null>(null);
  const [liabilities, setLiabilities] = useState<Record<string, unknown> | null>(null);
  const [receivables, setReceivables] = useState<Record<string, unknown> | null>(null);
  const [profit, setProfit] = useState<Record<string, unknown> | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [exceptions, setExceptions] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [p, l, r, pr, a, e] = await Promise.all([
          fetchPaymentsReport(),
          fetchLiabilities(),
          fetchReceivablesSummary(),
          fetchProfitability({ channel: "all" }),
          listApprovals({ status: "pending" }),
          listExceptions(),
        ]);
        if (cancelled) return;
        setPayments(p.data);
        setLiabilities(l.data);
        setReceivables(r.data);
        setProfit(pr.data);
        setPendingApprovals(unwrapList(a.data).length);
        setExceptions(unwrapList(e.data).length);
      } catch (err) {
        if (!cancelled) {
          pushToast({ title: "Finance dashboard failed", description: errorMessage(err), tone: "error" });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pushToast]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading finance…" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Finance" }]}
        title="Finance dashboard"
        description="Actual report payloads from finance services — states are explicit, not invented."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Pending approvals" value={formatCount(pendingApprovals)} />
        <KpiCard label="Open exceptions" value={formatCount(exceptions)} />
        <KpiCard
          label="Payments keys"
          value={formatCount(payments ? Object.keys(payments).length : 0)}
          hint="Report fields present"
        />
        <KpiCard
          label="Liability keys"
          value={formatCount(liabilities ? Object.keys(liabilities).length : 0)}
          hint="Gift card / store credit snapshot"
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <pre className="surface-panel max-h-64 overflow-auto p-4 text-xs">
          {JSON.stringify({ payments, receivables, profit }, null, 2)}
        </pre>
        <div className="surface-panel grid gap-2 p-4 text-sm">
          <Link className="text-[var(--color-ai-violet)]" to="/finance/transactions">
            Payment transactions →
          </Link>
          <Link className="text-[var(--color-ai-violet)]" to="/finance/reconciliation">
            Bank / COD reconciliation →
          </Link>
          <Link className="text-[var(--color-ai-violet)]" to="/finance/approvals">
            Maker-checker approvals →
          </Link>
          <Link className="text-[var(--color-ai-violet)]" to="/finance/reports">
            Exports & reports →
          </Link>
        </div>
      </div>
    </div>
  );
}
