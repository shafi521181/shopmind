import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import { listTickets, type SupportTicket } from "@/services/crm";

export function TicketDirectoryPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<SupportTicket[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (status) params.status = status;
      const res = await listTickets(params);
      const p = unwrapPaginator<SupportTicket>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Tickets load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, status]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<SupportTicket>[] = [
    {
      id: "subject",
      header: "Ticket",
      sortable: true,
      filterable: true,
      sortValue: (r) => r.subject,
      filterValue: (r) => r.subject,
      cell: (r) => (
        <Link className="font-medium text-[var(--color-ai-violet)] hover:underline" to={`/customers/support/${r.id}`}>
          #{r.id} {r.subject}
        </Link>
      ),
    },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "priority", header: "Priority", cell: (r) => <StatusBadge status={r.priority ?? "normal"} /> },
    { id: "assignee", header: "Assignee", cell: (r) => r.assignee?.email ?? r.assigned_to ?? "Unassigned" },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Customers", to: "/customers" }, { label: "Support" }]}
        title="Support ticket management"
        description="Assign, escalate, resolve, and close customer tickets."
      />
      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
        >
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </Select>
        <Button variant="secondary" onClick={() => void load()}>Refresh</Button>
      </div>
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
      />
    </div>
  );
}
