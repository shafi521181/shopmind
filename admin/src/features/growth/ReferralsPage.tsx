import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import { listReferrals, type ReferralRow } from "@/services/marketing";

export function ReferralsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<ReferralRow[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (status) params.status = status;
      const res = await listReferrals(params);
      const p = unwrapPaginator<ReferralRow>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Referrals load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, status]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<ReferralRow>[] = [
    { id: "code", header: "Code", cell: (r) => <span className="font-mono text-xs">{r.code ?? "—"}</span> },
    {
      id: "referrer",
      header: "Referrer",
      cell: (r) => r.referrer ? `${r.referrer.name ?? "User"} (${r.referrer.email ?? r.referrer_user_id})` : `#${r.referrer_user_id ?? "—"}`,
    },
    {
      id: "referee",
      header: "Referee",
      cell: (r) =>
        r.referee
          ? `${r.referee.name ?? "User"} (${r.referee.email ?? r.referee_user_id})`
          : r.referee_user_id
            ? `#${r.referee_user_id}`
            : "Pending invite",
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.reward_status ?? r.status ?? "pending"} /> },
    {
      id: "created",
      header: "Created",
      cell: (r) => (r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Loyalty", to: "/growth/loyalty" }, { label: "Referrals" }]}
        title="Referrals"
        description="Referral codes, attached referees, and reward qualification status."
        actions={
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="attached">Attached</option>
            <option value="rewarded">Rewarded</option>
          </Select>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        server={
          meta
            ? {
                page: meta.current_page,
                pageCount: meta.last_page,
                total: meta.total,
                pageSize: meta.per_page,
                onPageChange: setPage,
              }
            : undefined
        }
        emptyTitle="No referrals recorded"
        emptyDescription="Configure referral rules in Loyalty & Rewards when launching referrals."
      />
    </div>
  );
}
