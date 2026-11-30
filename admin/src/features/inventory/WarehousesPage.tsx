import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import {
  WarehouseForm,
  type WarehouseFormPayload,
} from "@/features/inventory/components/WarehouseForm";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  createBin,
  createWarehouse,
  listWarehouses,
  updateWarehouse,
  type Warehouse,
} from "@/services/inventory";

export function WarehousesPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [busy, setBusy] = useState(false);
  const [binForm, setBinForm] = useState({ warehouse_id: "", code: "", name: "" });

  async function load() {
    setLoading(true);
    try {
      const res = await listWarehouses();
      setRows(unwrapList<Warehouse>(res.data));
    } catch (err) {
      pushToast({ title: "Warehouses load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreate() {
    setEditing(null);
    setDrawerOpen(true);
  }

  function openEdit(w: Warehouse) {
    setEditing(w);
    setDrawerOpen(true);
  }

  async function handleSubmit(payload: WarehouseFormPayload) {
    setBusy(true);
    try {
      if (editing) {
        await updateWarehouse(editing.id, payload);
        pushToast({ title: "Warehouse updated", tone: "success" });
      } else {
        await createWarehouse(payload);
        pushToast({ title: "Warehouse created", tone: "success" });
      }
      setDrawerOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      pushToast({
        title: editing ? "Update failed" : "Create failed",
        description: errorMessage(err),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<Warehouse>[] = [
    {
      id: "name",
      header: "Warehouse",
      sortable: true,
      filterable: true,
      sortValue: (r) => r.name,
      filterValue: (r) => `${r.name} ${r.code ?? ""}`,
      cell: (r) => (
        <div>
          <button
            type="button"
            className="font-semibold text-[var(--color-primary)] hover:underline"
            onClick={() => openEdit(r)}
          >
            {r.name}
          </button>
          <div className="text-xs text-muted">
            {r.code ?? "—"} {r.is_default ? "· Default" : ""}
          </div>
        </div>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (r) => <StatusBadge status={r.status ?? "active"} />,
    },
    {
      id: "location",
      header: "Location",
      cell: (r) => [r.division, r.district, r.address].filter(Boolean).join(" / ") || "—",
    },
    {
      id: "bins",
      header: "Bins",
      cell: (r) => ((r.bins ?? []).length ? (r.bins ?? []).map((b) => b.code).join(", ") : "None"),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => openEdit(r)}>
          View / Edit
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Inventory", to: "/commerce/inventory" }, { label: "Warehouses" }]}
        title="Warehouse directory & bins"
        description="Manage warehouses, locations, contact details, default flag, and bin locations."
        actions={
          <>
            <Button variant="secondary" onClick={() => void load()}>
              Refresh
            </Button>
            <Button onClick={openCreate}>+ Add warehouse</Button>
          </>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <Select
          label="Warehouse"
          value={binForm.warehouse_id}
          onChange={(e) => setBinForm({ ...binForm, warehouse_id: e.target.value })}
        >
          <option value="">Select</option>
          {rows.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </Select>
        <Input label="Bin code" value={binForm.code} onChange={(e) => setBinForm({ ...binForm, code: e.target.value })} />
        <Input label="Bin name" value={binForm.name} onChange={(e) => setBinForm({ ...binForm, name: e.target.value })} />
        <div className="flex items-end">
          <Button
            className="w-full"
            disabled={!binForm.warehouse_id || !binForm.code}
            onClick={() =>
              void createBin(binForm.warehouse_id, {
                code: binForm.code,
                name: binForm.name || undefined,
              })
                .then(() => {
                  setBinForm({ warehouse_id: binForm.warehouse_id, code: "", name: "" });
                  pushToast({ title: "Bin created", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Bin create failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Add bin
          </Button>
        </div>
      </div>

      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />

      <Drawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
        title={editing ? `Warehouse · ${editing.name}` : "Create warehouse"}
      >
        <div className="p-4">
          <WarehouseForm
            key={editing ? `edit-${editing.id}` : "create"}
            mode={editing ? "edit" : "create"}
            initial={editing}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => {
              setDrawerOpen(false);
              setEditing(null);
            }}
          />
        </div>
      </Drawer>
    </div>
  );
}
