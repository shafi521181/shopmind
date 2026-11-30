import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { CatalogTransferPanel } from "@/features/catalog/CatalogTransferPanel";
import {
  bulkUpdateProducts,
  getBulkJob,
  listProducts,
  type CatalogProduct,
} from "@/services/catalog";

export function BulkOperationsPage() {
  const { pushToast } = useUi();
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [status, setStatus] = useState("published");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [jobUuid, setJobUuid] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void listProducts({ per_page: "100" })
      .then((res) => setProducts(unwrapList<CatalogProduct>(res.data)))
      .catch((err) =>
        pushToast({ title: "Products load failed", description: errorMessage(err), tone: "error" }),
      );
  }, [pushToast]);

  function toggle(id: number) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function runBulk() {
    setConfirmOpen(false);
    setBusy(true);
    try {
      const idempotencyKey = `bulk-${Date.now()}-${selected.join("-")}`;
      const res = await bulkUpdateProducts({
        idempotency_key: idempotencyKey,
        updates: selected.map((id) => ({
          id,
          fields: {
            status,
            ...(categoryId.trim() ? { category_id: Number(categoryId) } : {}),
            ...(brandId.trim() ? { brand_id: Number(brandId) } : {}),
          },
        })),
      });
      const uuid = String(res.data.job_uuid ?? res.data.uuid ?? "");
      setJobUuid(uuid || null);
      setJobStatus(String(res.data.status ?? "queued"));
      pushToast({ title: "Bulk job submitted", description: uuid || "accepted", tone: "success" });
      if (uuid) {
        const job = await getBulkJob(uuid);
        setJobStatus(String(job.data.status ?? job.data.state ?? "unknown"));
      }
    } catch (err) {
      pushToast({ title: "Bulk update failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Catalog", to: "/commerce/catalog/products" }, { label: "Bulk" }]}
        title="Bulk operations"
        description="Apply confirmed status, category, or brand changes, or import and export the catalog."
      />
      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <Select label="Target status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Category id</span>
          <input className="rounded-[var(--radius-md)] border px-3 py-2" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} inputMode="numeric" aria-label="Category id" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Brand id</span>
          <input className="rounded-[var(--radius-md)] border px-3 py-2" value={brandId} onChange={(e) => setBrandId(e.target.value)} inputMode="numeric" aria-label="Brand id" />
        </label>
        <Button disabled={busy || selected.length === 0} onClick={() => setConfirmOpen(true)}>
          Apply to {selected.length} products
        </Button>
        {jobUuid ? (
          <div className="text-sm">
            Job <span className="font-mono text-xs">{jobUuid}</span>{" "}
            <StatusBadge status={jobStatus} />
          </div>
        ) : null}
      </div>
      <div className="surface-panel max-h-[28rem] overflow-auto p-2">
        <table className="min-w-full text-sm">
          <thead className="sticky top-0 bg-[var(--color-surface-low)] text-left text-xs uppercase text-muted">
            <tr>
              <th className="px-3 py-2">Select</th>
              <th>Product</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selected.includes(p.id)}
                    onChange={() => toggle(p.id)}
                    aria-label={`Select ${p.name}`}
                  />
                </td>
                <td>{p.name}</td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <CatalogTransferPanel selectedIds={selected} />
      <ConfirmDialog
        open={confirmOpen}
        title="Confirm bulk status change"
        message={`Set status to “${status}” for ${selected.length} products${categoryId.trim() ? `, category ${categoryId}` : ""}${brandId.trim() ? `, brand ${brandId}` : ""}? Price and stock are not changed.`}
        confirmLabel="Run bulk job"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void runBulk()}
      />
    </div>
  );
}
