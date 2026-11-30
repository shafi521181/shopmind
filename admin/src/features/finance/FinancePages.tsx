import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import {
  decideApproval,
  fetchLiabilities,
  fetchPaymentsReport,
  fetchProfitability,
  fetchReceivablesSummary,
  getBankImport,
  getChargeback,
  getCodRemittance,
  getInvoice,
  getRefund,
  getSettlement,
  getTransaction,
  initiateOrderRefund,
  investigateException,
  listApprovals,
  listBankImports,
  listChargebacks,
  listCodRemittances,
  listCreditNotes,
  listExceptions,
  listExports,
  listInvoices,
  listPeriods,
  listReceivables,
  listReconciliationRecords,
  listRefunds,
  listSettlements,
  listTransactions,
  matchBankImport,
  queueExport,
  reconcileCod,
  resolveException,
} from "@/services/finance";
import { GenericFinanceListPage } from "./GenericFinanceListPage";

type FinanceApproval = Record<string, unknown> & { id: number };

export function FinanceTransactionsPage() {
  const loader = useCallback((p?: Record<string, string>) => listTransactions(p), []);
  const detailLoader = useCallback((id: number | string) => getTransaction(id), []);
  return (
    <GenericFinanceListPage
      title="Payment transactions"
      crumb="Payments"
      description="Read-only gateway ledger rows — secrets/signatures masked; live status is provider-reported."
      loader={loader}
      detailLoader={detailLoader}
      searchable
      amountKeys={["amount_minor", "captured_amount_minor"]}
    />
  );
}

export function FinanceSettlementsPage() {
  const loader = useCallback((p?: Record<string, string>) => listSettlements(p), []);
  const detailLoader = useCallback((id: number | string) => getSettlement(id), []);
  return (
    <GenericFinanceListPage
      title="Gateway settlements"
      crumb="Settlements"
      description="Settlement batches and net amounts from payment providers."
      loader={loader}
      detailLoader={detailLoader}
      searchable
    />
  );
}

export function FinanceInvoicesPage() {
  const loader = useCallback((p?: Record<string, string>) => listInvoices(p), []);
  const detailLoader = useCallback((id: number | string) => getInvoice(id), []);
  return (
    <GenericFinanceListPage
      title="Invoices"
      crumb="Invoices"
      description="Issued invoices with line items, totals, and order/receivable links."
      loader={loader}
      detailLoader={detailLoader}
      searchable
      amountKeys={["total_amount_minor", "balance_amount_minor"]}
    />
  );
}

export function FinanceCreditNotesPage() {
  const loader = useCallback((p?: Record<string, string>) => listCreditNotes(p), []);
  return (
    <GenericFinanceListPage
      title="Credit notes"
      crumb="Credit notes"
      description="Credit notes linked to invoices and refunds."
      loader={loader}
    />
  );
}

export function FinanceRefundsPage() {
  const { pushToast } = useUi();
  const [orderNumber, setOrderNumber] = useState("");
  const [amountMajor, setAmountMajor] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const loader = useCallback((p?: Record<string, string>) => listRefunds(p), [refreshKey]);
  const detailLoader = useCallback((id: number | string) => getRefund(id), []);

  async function submitRefund() {
    const amount = Math.round(Number(amountMajor) * 100);
    if (!orderNumber.trim() || !Number.isFinite(amount) || amount < 1) {
      pushToast({ tone: "error", title: "Enter order number and positive amount" });
      return;
    }
    setBusy(true);
    try {
      await initiateOrderRefund(orderNumber.trim(), {
        amount_minor: amount,
        idempotency_key: `admin-refund-${orderNumber.trim()}-${amount}-${Date.now()}`,
        reason: "Admin finance refund",
      });
      pushToast({ tone: "success", title: "Refund submitted" });
      setRefreshKey((k) => k + 1);
    } catch (err) {
      pushToast({ tone: "error", title: "Refund failed", description: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="surface-panel space-y-3 p-4">
        <h3 className="text-sm font-semibold">Initiate refund</h3>
        <p className="text-xs text-muted">
          Requires finance.manage. Uses RefundService guards (idempotency, over-refund). Does not mark orders paid.
        </p>
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Order number"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
          />
          <Input
            placeholder="Amount (BDT)"
            value={amountMajor}
            onChange={(e) => setAmountMajor(e.target.value)}
          />
          <Button disabled={busy} onClick={() => void submitRefund()}>
            Submit refund
          </Button>
        </div>
      </div>
      <GenericFinanceListPage
        title="Refund finance"
        crumb="Refunds"
        description="Refund ledger — status visibility; initiation above uses verified refund service."
        loader={loader}
        detailLoader={detailLoader}
        searchable
      />
    </div>
  );
}

export function FinanceReceivablesPage() {
  const { pushToast } = useUi();
  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const loader = useCallback((p?: Record<string, string>) => listReceivables(p), []);

  useEffect(() => {
    void fetchReceivablesSummary()
      .then((r) => setSummary(r.data))
      .catch((err) =>
        pushToast({ title: "Receivables summary failed", description: errorMessage(err), tone: "error" }),
      );
  }, [pushToast]);

  return (
    <div className="space-y-4">
      {summary ? (
        <pre className="surface-panel max-h-40 overflow-auto p-3 text-xs">{JSON.stringify(summary, null, 2)}</pre>
      ) : null}
      <GenericFinanceListPage
        title="Corporate receivables"
        crumb="Receivables"
        description="B2B open balances and aging from finance services."
        loader={loader}
        amountKeys={["balance_amount_minor", "amount_minor"]}
      />
    </div>
  );
}

export function FinanceChargebacksPage() {
  const loader = useCallback((p?: Record<string, string>) => listChargebacks(p), []);
  const detailLoader = useCallback((id: number | string) => getChargeback(id), []);
  return (
    <GenericFinanceListPage
      title="Chargebacks"
      crumb="Chargebacks"
      description="Dispute / chargeback cases with provider status."
      loader={loader}
      detailLoader={detailLoader}
    />
  );
}

export function FinanceReconciliationPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canReconcile = hasPermission("finance.reconcile");
  const [bank, setBank] = useState<Record<string, unknown>[]>([]);
  const [cod, setCod] = useState<Record<string, unknown>[]>([]);
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [exceptions, setExceptions] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, c, e, r] = await Promise.all([
        listBankImports(),
        listCodRemittances(),
        listExceptions(),
        listReconciliationRecords(),
      ]);
      setBank(unwrapList(b.data));
      setCod(unwrapList(c.data));
      setExceptions(unwrapList(e.data));
      setRecords(unwrapList(r.data));
    } catch (err) {
      pushToast({ title: "Reconciliation load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const bankCols: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    { id: "bank", header: "Bank", cell: (r) => String(r.bank_name ?? "—") },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            className="!px-2 !py-1 text-xs"
            onClick={() => void getBankImport(Number(r.id)).then((res) => setDetail(res.data))}
          >
            View
          </Button>
          {canReconcile ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() =>
                void matchBankImport(Number(r.id))
                  .then(() => {
                    pushToast({ title: "Auto-match run", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Match failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Auto-match
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const codCols: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    {
      id: "amount",
      header: "Amount",
      cell: (r) => formatMinor(Number(r.total_amount_minor ?? r.remitted_amount_minor ?? 0)),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            className="!px-2 !py-1 text-xs"
            onClick={() => void getCodRemittance(Number(r.id)).then((res) => setDetail(res.data))}
          >
            View
          </Button>
          {canReconcile ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() =>
                void reconcileCod(Number(r.id))
                  .then(() => {
                    pushToast({ title: "COD reconciled", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Reconcile failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Reconcile
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const excCols: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    {
      id: "amount",
      header: "Amount",
      cell: (r) => formatMinor(Number(r.amount_minor ?? 0)),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) =>
        canReconcile ? (
          <div className="flex gap-1">
            <Button
              variant="ghost"
              className="!px-2 !py-1 text-xs"
              onClick={() => void investigateException(Number(r.id)).then(() => load())}
            >
              Investigate
            </Button>
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => void resolveException(Number(r.id), "resolved", "Resolved in Admin").then(() => load())}
            >
              Resolve
            </Button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  const recCols: Column<Record<string, unknown>>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    { id: "type", header: "Type", cell: (r) => String(r.reconciliation_type ?? r.type ?? "—") },
    { id: "ref", header: "Notes", cell: (r) => String(r.notes ?? r.reference ?? "—") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        crumbs={[{ label: "Finance", to: "/finance" }, { label: "Bank / COD" }]}
        title="Bank & COD reconciliation"
        description="Bank imports, COD remittances, reconciliation records, and unmatched exceptions."
        actions={
          <Button variant="secondary" onClick={() => void load()}>
            Refresh
          </Button>
        }
      />
      {loading ? (
        <Spinner label="Loading reconciliation…" />
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">Bank imports</h2>
            <DataTable columns={bankCols} rows={bank} rowKey={(r) => `b-${r.id}`} loading={false} />
          </section>
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">COD remittances</h2>
            <DataTable columns={codCols} rows={cod} rowKey={(r) => `c-${r.id}`} loading={false} />
          </section>
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">Reconciliation records</h2>
            <DataTable columns={recCols} rows={records} rowKey={(r) => `r-${r.id}`} loading={false} />
          </section>
          <section className="space-y-2">
            <h2 className="text-sm font-semibold">Exceptions</h2>
            <DataTable columns={excCols} rows={exceptions} rowKey={(r) => `e-${r.id}`} loading={false} />
          </section>
        </>
      )}

      <Drawer open={detail != null} onClose={() => setDetail(null)} title="Reconciliation detail">
        {detail ? (
          <pre className="p-4 text-xs overflow-auto">{JSON.stringify(detail, null, 2)}</pre>
        ) : null}
      </Drawer>
    </div>
  );
}

export function FinanceLiabilitiesPage() {
  const { pushToast } = useUi();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchLiabilities()
      .then((r) => setData(r.data))
      .catch((err) =>
        pushToast({ title: "Liabilities failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Finance", to: "/finance" }, { label: "Liabilities" }]}
        title="Gift card & store credit liabilities"
        description="Outstanding liability snapshot from finance reports — not projected balances."
      />
      {loading ? (
        <Spinner label="Loading liabilities…" />
      ) : (
        <pre className="surface-panel overflow-auto p-4 text-xs">{JSON.stringify(data, null, 2)}</pre>
      )}
    </div>
  );
}

export function FinanceProfitabilityPage() {
  const { pushToast } = useUi();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetchProfitability({ channel: "all" })
      .then((r) => setData(r.data))
      .catch((err) =>
        pushToast({ title: "Profitability failed", description: errorMessage(err), tone: "error" }),
      )
      .finally(() => setLoading(false));
  }, [pushToast]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Finance", to: "/finance" }, { label: "Profitability" }]}
        title="Profitability"
        description="Channel profitability from finance report service."
      />
      {loading ? (
        <Spinner label="Loading profitability…" />
      ) : (
        <pre className="surface-panel overflow-auto p-4 text-xs">{JSON.stringify(data, null, 2)}</pre>
      )}
    </div>
  );
}

export function FinanceApprovalsPage() {
  const { hasPermission } = useAuth();
  const canApprove = hasPermission("finance.approve");
  const { pushToast } = useUi();
  const [rows, setRows] = useState<FinanceApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [decideId, setDecideId] = useState<number | null>(null);
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listApprovals({ status: "pending" });
      setRows(unwrapList<FinanceApproval>(res.data));
    } catch (err) {
      pushToast({ title: "Approvals failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<FinanceApproval>[] = [
    { id: "id", header: "ID", cell: (r) => String(r.id) },
    { id: "type", header: "Type", cell: (r) => String(r.type ?? r.approval_type ?? "—") },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={String(r.status ?? "—")} /> },
    {
      id: "actions",
      header: "",
      cell: (r) =>
        canApprove ? (
          <div className="flex gap-2">
            <button
              type="button"
              className="text-xs text-emerald-700"
              onClick={() => {
                setDecision("approved");
                setDecideId(r.id);
              }}
            >
              Approve
            </button>
            <button
              type="button"
              className="text-xs text-rose-700"
              onClick={() => {
                setDecision("rejected");
                setDecideId(r.id);
              }}
            >
              Reject
            </button>
          </div>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Finance", to: "/finance" }, { label: "Approvals" }]}
        title="Finance approvals"
        description="Maker-checker queue — checkers decide pending finance actions."
      />
      <DataTable columns={columns} rows={rows} rowKey={(r) => String(r.id)} loading={loading} />
      <ConfirmDialog
        open={decideId != null}
        title={`${decision === "approved" ? "Approve" : "Reject"} #${decideId}`}
        message="Checker decision is recorded against the approval request."
        confirmLabel={decision === "approved" ? "Approve" : "Reject"}
        danger={decision === "rejected"}
        onCancel={() => setDecideId(null)}
        onConfirm={() => {
          if (decideId == null) return;
          const id = decideId;
          setDecideId(null);
          void decideApproval(id, decision)
            .then(() => {
              pushToast({ title: `Approval ${decision}`, tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Decision failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}

export function FinanceReportsPage() {
  const { hasPermission } = useAuth();
  const canExport = hasPermission("finance.export");
  const { pushToast } = useUi();
  const [payments, setPayments] = useState<Record<string, unknown> | null>(null);
  const [periods, setPeriods] = useState<Record<string, unknown>[]>([]);
  const [exports, setExports] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [p, pe, ex] = await Promise.all([fetchPaymentsReport(), listPeriods(), listExports()]);
        setPayments(p.data);
        setPeriods(unwrapList(pe.data));
        setExports(unwrapList(ex.data));
      } catch (err) {
        pushToast({ title: "Reports failed", description: errorMessage(err), tone: "error" });
      } finally {
        setLoading(false);
      }
    })();
  }, [pushToast]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Finance", to: "/finance" }, { label: "Reports" }]}
        title="Financial reports & export"
        description="Report payloads and export jobs from finance services — only real service data."
        actions={
          canExport ? (
            <Button
              variant="secondary"
              disabled={exporting}
              onClick={() => {
                void (async () => {
                  setExporting(true);
                  try {
                    await queueExport({ export_type: "payments" });
                    pushToast({ title: "Export queued", tone: "success" });
                    const ex = await listExports();
                    setExports(unwrapList(ex.data));
                  } catch (err) {
                    pushToast({ title: "Export failed", description: errorMessage(err), tone: "error" });
                  } finally {
                    setExporting(false);
                  }
                })();
              }}
            >
              Queue payments export
            </Button>
          ) : null
        }
      />
      {loading ? (
        <Spinner label="Loading reports…" />
      ) : (
        <pre className="surface-panel max-h-[28rem] overflow-auto p-4 text-xs">
          {JSON.stringify({ payments, periods, exports }, null, 2)}
        </pre>
      )}
    </div>
  );
}
