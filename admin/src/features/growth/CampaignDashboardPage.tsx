import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  activateCampaign,
  approveCampaign,
  listCampaigns,
  pauseCampaign,
  submitCampaign,
  type Campaign,
} from "@/services/marketing";

export function CampaignDashboardPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canApprove = hasPermission("promotions.approve");
  const [pending, setPending] = useState<{
    id: number;
    action: "submit" | "approve" | "activate" | "pause";
  } | null>(null);

  const table = useServerTable<Campaign>({
    urlKey: "campaigns",
    defaultSort: "id",
    defaultDirection: "desc",
    defaultFilters: { status: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listCampaigns(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<Campaign>(res);
    },
  });

  const columns: Column<Campaign>[] = [
    {
      id: "name",
      header: "Campaign",
      sortable: true,
      cell: (r) => (
        <Link className="font-semibold text-[var(--color-primary)] hover:underline" to={`/growth/promotions/builder?id=${r.id}`}>
          {r.name}
        </Link>
      ),
    },
    { id: "status", header: "Status", sortable: true, cell: (r) => <StatusBadge status={r.status} /> },
    { id: "flash", header: "Flash", cell: (r) => (r.is_flash_sale ? "Yes" : "No") },
    {
      id: "window",
      header: "Window",
      cell: (r) =>
        `${r.starts_at ? new Date(r.starts_at).toLocaleDateString() : "—"} → ${
          r.ends_at ? new Date(r.ends_at).toLocaleDateString() : "—"
        }`,
    },
    {
      id: "actions",
      header: "Workflow",
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          <Button
            variant="ghost"
            className="!px-2 !py-1 text-xs"
            onClick={() => setPending({ id: r.id, action: "submit" })}
          >
            Submit
          </Button>
          {canApprove ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setPending({ id: r.id, action: "approve" })}
            >
              Approve
            </Button>
          ) : null}
          {r.status === "active" ? (
            <Button
              variant="ghost"
              className="!px-2 !py-1 text-xs"
              onClick={() => setPending({ id: r.id, action: "pause" })}
            >
              Pause
            </Button>
          ) : (
            <Button className="!px-2 !py-1 text-xs" onClick={() => setPending({ id: r.id, action: "activate" })}>
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth" }, { label: "Campaigns" }]}
        title="Campaign dashboard"
        description="Draft → review → approve → activate. Approvals require promotions.approve."
        actions={
          <Link to="/growth/promotions/builder">
            <Button>New campaign</Button>
          </Link>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <SearchInput
          label="Search campaigns"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Name or slug"
        />
        <Select
          label="Status"
          value={table.filters.status}
          onChange={(e) => table.setFilter("status", e.target.value)}
        >
          <option value="">All</option>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
        </Select>
      </div>

      <DataTable
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        loading={table.loading}
        error={table.error}
        onRetry={table.reload}
        server={{
          page: table.meta.current_page,
          pageCount: table.meta.last_page,
          total: table.meta.total,
          pageSize: table.perPage,
          sort: table.sort,
          direction: table.direction,
          onPageChange: table.setPage,
          onPageSizeChange: table.setPerPage,
          onSortChange: table.toggleSort,
          pageSizes: table.pageSizes,
        }}
      />

      <ConfirmDialog
        open={pending != null}
        title={`Confirm ${pending?.action}?`}
        message="Campaign status transitions are explicit and permission-gated."
        confirmLabel="Confirm"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          const { id, action } = pending;
          setPending(null);
          const run =
            action === "submit"
              ? submitCampaign(id)
              : action === "approve"
                ? approveCampaign(id)
                : action === "pause"
                  ? pauseCampaign(id)
                  : activateCampaign(id);
          void run
            .then(() => {
              pushToast({ title: `Campaign ${action}`, tone: "success" });
              table.reload();
            })
            .catch((err) =>
              pushToast({ title: `${action} failed`, description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
