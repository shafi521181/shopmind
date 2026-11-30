import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapPaginator } from "@/lib/paginator";
import { customersSummary, listCustomers, type CrmCustomer } from "@/services/crm";

export function CustomerDirectoryPage() {
  const { pushToast } = useUi();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Array<string | number>>([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, vip: 0, lead: 0 });

  const table = useServerTable<CrmCustomer>({
    urlKey: "customers",
    defaultSort: "created_at",
    defaultDirection: "desc",
    defaultFilters: {
      lifecycle_stage: "",
      registered_from: "",
      registered_to: "",
    },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listCustomers(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<CrmCustomer>(res);
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    void customersSummary({ signal: controller.signal })
      .then((res) => setSummary(res.data))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (table.error) {
      pushToast({ title: "Customers load failed", description: table.error, tone: "error" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table.error]);

  const columns = useMemo<Column<CrmCustomer>[]>(
    () => [
      {
        id: "name",
        header: "Customer",
        sortable: true,
        cell: (r) => (
          <div className="flex min-w-[12rem] items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-xs font-bold text-[var(--color-primary)]">
              {(r.profile?.display_name ?? r.name ?? r.email).slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <Link
                className="block truncate font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)]"
                to={`/customers/${r.id}`}
              >
                {r.profile?.display_name ?? r.name ?? r.email}
              </Link>
              <p className="truncate text-xs text-muted md:hidden">{r.email}</p>
            </div>
          </div>
        ),
      },
      {
        id: "email",
        header: "Email",
        sortable: true,
        cell: (r) => <span className="text-sm text-muted">{r.email}</span>,
        className: "hidden md:table-cell",
      },
      {
        id: "lifecycle",
        header: "Lifecycle",
        cell: (r) => <StatusBadge status={r.profile?.lifecycle_stage ?? "lead"} />,
      },
      {
        id: "created_at",
        header: "Registered",
        sortable: true,
        cell: (r) => (
          <span className="text-xs text-muted">
            {r.created_at ? new Date(r.created_at).toLocaleDateString() : "—"}
          </span>
        ),
        className: "hidden lg:table-cell",
      },
      {
        id: "tags",
        header: "Tags",
        cell: (r) => (
          <span className="text-xs text-muted">{(r.profile?.tags ?? []).join(", ") || "—"}</span>
        ),
        className: "hidden lg:table-cell",
      },
      {
        id: "actions",
        header: "Actions",
        cell: (r) => (
          <ActionMenu
            label={`Actions for customer ${r.id}`}
            items={[
              {
                id: "view",
                label: "View 360",
                onSelect: () => navigate(`/customers/${r.id}`),
              },
            ]}
          />
        ),
      },
    ],
    [navigate],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        crumbs={[{ label: "Customers" }]}
        title="Customers"
        description="Server-paginated CRM directory. Marketing actions require recorded consent."
        actions={
          <Button variant="secondary" onClick={() => table.reload()}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total customers"
          value={String(summary.total)}
          hint="Authoritative CRM count"
          period="Live"
          source="crm/customers/summary"
        />
        <KpiCard label="Active" value={String(summary.active)} period="Live" source="crm/summary" />
        <KpiCard label="VIP" value={String(summary.vip)} period="Live" source="crm/summary" />
        <KpiCard label="Leads" value={String(summary.lead)} period="Live" source="crm/summary" />
      </div>

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <SearchInput
          label="Search"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="Name or email"
        />
        <Select
          label="Lifecycle"
          value={table.filters.lifecycle_stage}
          onChange={(e) => table.setFilter("lifecycle_stage", e.target.value)}
        >
          <option value="">All</option>
          <option value="lead">Lead</option>
          <option value="active">Active</option>
          <option value="at_risk">At risk</option>
          <option value="churned">Churned</option>
          <option value="vip">VIP</option>
        </Select>
        <Input
          label="Registered from"
          type="date"
          value={table.filters.registered_from}
          onChange={(e) => table.setFilter("registered_from", e.target.value)}
        />
        <Input
          label="Registered to"
          type="date"
          value={table.filters.registered_to}
          onChange={(e) => table.setFilter("registered_to", e.target.value)}
        />
      </div>

      <div className="grid gap-3 md:hidden">
        {table.rows.map((r) => (
          <Link key={r.id} to={`/customers/${r.id}`} className="surface-panel block space-y-1 p-4">
            <div className="font-semibold">{r.profile?.display_name ?? r.name ?? r.email}</div>
            <div className="text-sm text-muted">{r.email}</div>
            <StatusBadge status={r.profile?.lifecycle_stage ?? "lead"} />
          </Link>
        ))}
      </div>

      <div className="hidden md:block">
        <DataTable
          columns={columns}
          rows={table.rows}
          rowKey={(r) => r.id}
          loading={table.loading}
          error={table.error}
          onRetry={table.reload}
          emptyTitle="No customers"
          emptyDescription="Adjust search or lifecycle filters."
          selectable
          onSelectionChange={setSelected}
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
          bulkActions={[
            {
              id: "open",
              label: "Open 360",
              variant: "secondary",
              disabled: selected.length !== 1,
              onClick: () => {
                const id = selected[0];
                if (id != null) navigate(`/customers/${id}`);
              },
            },
          ]}
        />
      </div>
    </div>
  );
}
