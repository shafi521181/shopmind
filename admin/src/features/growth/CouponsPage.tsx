import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { CouponForm, type CouponFormPayload } from "@/features/growth/components/CouponForm";
import { buildListQuery, useServerTable } from "@/hooks/useServerTable";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator } from "@/lib/paginator";
import {
  approveCoupon,
  bulkCouponStatus,
  createCoupon,
  getCoupon,
  listCampaigns,
  listCoupons,
  toggleCoupon,
  updateCoupon,
  type Campaign,
  type Coupon,
} from "@/services/marketing";

export function CouponsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canApprove = hasPermission("promotions.approve");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [busy, setBusy] = useState(false);
  const [approveId, setApproveId] = useState<number | null>(null);

  const table = useServerTable<Coupon>({
    urlKey: "coupons",
    defaultSort: "id",
    defaultDirection: "desc",
    defaultFilters: { status: "" },
    fetchPage: async (query, signal) => {
      const qs = buildListQuery(query);
      const res = await listCoupons(Object.fromEntries(new URLSearchParams(qs).entries()), {
        signal,
      });
      return unwrapPaginator<Coupon>(res);
    },
  });

  useEffect(() => {
    void listCampaigns({ per_page: "100" })
      .then((res) => setCampaigns(unwrapList<Campaign>(res.data)))
      .catch(() => undefined);
  }, []);

  function openCreate() {
    setEditing(null);
    setDrawerOpen(true);
  }

  async function openDetail(row: Coupon) {
    setEditing(row);
    setDrawerOpen(true);
    try {
      const res = await getCoupon(row.id);
      setEditing(res.data);
    } catch {
      /* fallback */
    }
  }

  async function handleSubmit(payload: CouponFormPayload) {
    setBusy(true);
    try {
      if (editing) {
        await updateCoupon(editing.id, payload);
        pushToast({ title: "Coupon updated", tone: "success" });
      } else {
        await createCoupon(payload);
        pushToast({ title: "Coupon created", tone: "success" });
      }
      setDrawerOpen(false);
      setEditing(null);
      table.reload();
    } catch (err) {
      pushToast({
        title: editing ? "Save failed" : "Create failed",
        description: errorMessage(err),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<Coupon>[] = [
    {
      id: "code",
      header: "Code",
      sortable: true,
      cell: (r) => (
        <button
          type="button"
          className="font-mono text-xs font-semibold text-[var(--color-primary)] hover:underline"
          onClick={() => void openDetail(r)}
        >
          {r.code}
        </button>
      ),
    },
    { id: "status", header: "Status", sortable: true, cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "discount",
      header: "Discount",
      sortable: true,
      cell: (r) =>
        r.discount_type === "percent_off"
          ? `${r.discount_value}%`
          : `${(r.discount_value / 100).toFixed(2)} BDT`,
    },
    {
      id: "redemptions",
      header: "Usage",
      cell: (r) => (
        <span className="text-xs tabular-nums">
          {r.redemption_count ?? 0}
          {r.max_redemptions ? ` / ${r.max_redemptions}` : ""}
        </span>
      ),
    },
    {
      id: "campaign",
      header: "Campaign",
      cell: (r) => r.campaign?.name ?? "Standalone",
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => void openDetail(r)}>
            View / Edit
          </Button>
          {r.status !== "pending" ? (
            <Button
              variant="ghost"
              className="!px-2 !py-1 text-xs"
              onClick={() =>
                void toggleCoupon(r.id, r.status !== "active")
                  .then(() => {
                    pushToast({
                      title: r.status === "active" ? "Coupon disabled" : "Coupon enabled",
                      tone: "success",
                    });
                    table.reload();
                  })
                  .catch((err) =>
                    pushToast({ title: "Toggle failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              {r.status === "active" ? "Disable" : "Enable"}
            </Button>
          ) : null}
          {canApprove && r.status === "pending" ? (
            <Button
              variant="secondary"
              className="!px-2 !py-1 text-xs"
              onClick={() => setApproveId(r.id)}
            >
              Approve
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  async function bulkToggle(enabled: boolean) {
    if (!selectedIds.length) return;
    try {
      const res = await bulkCouponStatus(selectedIds.map(Number), enabled);
      pushToast({
        title: `Updated ${res.data.updated} coupon(s)`,
        description: res.data.failed?.length ? `${res.data.failed.length} skipped` : undefined,
        tone: "success",
      });
      setSelectedIds([]);
      table.reload();
    } catch (err) {
      pushToast({ title: "Bulk update failed", description: errorMessage(err), tone: "error" });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth", to: "/growth/promotions" }, { label: "Coupons" }]}
        title="Coupon management"
        description="Server-validated coupons with usage limits, windows, stacking rules, and approval gates."
        actions={
          <>
            <Button variant="secondary" onClick={() => table.reload()}>
              Refresh
            </Button>
            <Button onClick={openCreate}>+ Create coupon</Button>
          </>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <SearchInput
          label="Search coupon code"
          value={table.search}
          onChange={(e) => table.setSearch(e.target.value)}
          placeholder="SAVE10"
        />
        <Select
          label="Status"
          value={table.filters.status}
          onChange={(e) => table.setFilter("status", e.target.value)}
        >
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="pending">Pending approval</option>
          <option value="disabled">Disabled</option>
        </Select>
      </div>

      <DataTable
        columns={columns}
        rows={table.rows}
        rowKey={(r) => r.id}
        loading={table.loading}
        error={table.error}
        onRetry={table.reload}
        selectable
        onSelectionChange={setSelectedIds}
        bulkActions={[
          {
            id: "enable",
            label: "Enable",
            variant: "secondary",
            disabled: !selectedIds.length,
            onClick: () => void bulkToggle(true),
          },
          {
            id: "disable",
            label: "Disable",
            variant: "secondary",
            disabled: !selectedIds.length,
            onClick: () => void bulkToggle(false),
          },
        ]}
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

      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        title={editing ? `Coupon · ${editing.code}` : "Create coupon"}
      >
        <div className="space-y-4 p-4">
          <CouponForm
            key={editing ? `edit-${editing.id}-${editing.campaign_id ?? ""}` : "create"}
            mode={editing ? "edit" : "create"}
            initial={editing}
            campaigns={campaigns}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDrawerOpen(false);
              setEditing(null);
            }}
          />
          {editing && (editing.redemptions ?? []).length > 0 ? (
            <div className="border-t border-[var(--color-border)] pt-3">
              <p className="mb-1 text-xs font-semibold uppercase text-muted">Recent redemptions</p>
              <ul className="space-y-1 text-xs">
                {editing.redemptions?.map((red, i) => (
                  <li key={i}>
                    Order #{String(red.order_id ?? "")} · {String(red.discount_amount_minor ?? 0)} minor
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Drawer>

      <ConfirmDialog
        open={approveId != null}
        title="Approve coupon?"
        message="Approved coupons become redeemable per engine rules."
        confirmLabel="Approve"
        onCancel={() => setApproveId(null)}
        onConfirm={() => {
          if (approveId == null) return;
          const id = approveId;
          setApproveId(null);
          void approveCoupon(id)
            .then(() => {
              pushToast({ title: "Coupon approved", tone: "success" });
              table.reload();
            })
            .catch((err) =>
              pushToast({ title: "Approve failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
