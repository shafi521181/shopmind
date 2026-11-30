import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  catalogImportErrors,
  catalogImportHistory,
  downloadCatalogTemplate,
  executeCatalogImport,
  exportCatalog,
  getCatalogImport,
  previewCatalogImport,
  type CatalogTransferJob,
} from "@/services/catalog";

const PAGE_SIZE = 10;

function saveText(filename: string, content: string, base64 = false) {
  const bytes = base64 ? Uint8Array.from(atob(content), (char) => char.charCodeAt(0)) : new TextEncoder().encode(content);
  const url = URL.createObjectURL(new Blob([bytes]));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function CatalogTransferPanel({ selectedIds }: { selectedIds: number[] }) {
  const { hasPermission } = useAuth();
  const { pushToast } = useUi();
  const [mode, setMode] = useState("create_only");
  const [file, setFile] = useState<File | null>(null);
  const [mapFrom, setMapFrom] = useState("");
  const [mapTo, setMapTo] = useState("product_name");
  const [job, setJob] = useState<CatalogTransferJob | null>(null);
  const [page, setPage] = useState(0);
  const [acknowledge, setAcknowledge] = useState(false);
  const [history, setHistory] = useState<CatalogTransferJob[]>([]);
  const [format, setFormat] = useState<"csv" | "xlsx">("csv");
  const [statusFilter, setStatusFilter] = useState("");
  const [busy, setBusy] = useState(false);

  if (!hasPermission("catalog.manage")) {
    return <p>Permission required</p>;
  }

  const previewRows = job?.preview.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE) ?? [];

  async function upload() {
    if (!file) return;
    setBusy(true);
    try {
      const columnMap = mapFrom.trim() ? { [mapFrom.trim()]: mapTo } : {};
      const res = await previewCatalogImport(file, mode, columnMap);
      setJob(res.data);
      setPage(0);
      setAcknowledge(false);
    } catch (err) {
      pushToast({ title: "Import preview failed", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    if (!job) return;
    setBusy(true);
    try {
      const res = await executeCatalogImport(job.id, acknowledge);
      setJob(res.data);
    } catch (err) {
      pushToast({ title: "Import was not started", description: errorMessage(err), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (!job) return;
    const res = await getCatalogImport(job.id);
    setJob(res.data);
  }

  return (
    <section className="surface-panel space-y-4 p-4" aria-label="Catalog import and export">
      <h2 className="text-lg font-semibold">Import and export</h2>
      <p className="text-sm text-muted">
        Preview does not change products. Imported products stay draft. Stock is not changed here.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <Button
          variant="secondary"
          onClick={() =>
            void downloadCatalogTemplate("csv").then((res) => saveText(res.data.filename, res.data.content))
          }
        >
          Download CSV template
        </Button>
        <Select label="Import mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="create_only">Create only</option>
          <option value="update_existing">Update existing</option>
          <option value="upsert">Upsert</option>
        </Select>
        <Input label="Spreadsheet" type="file" accept=".csv,.xlsx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <Input label="Map column" value={mapFrom} onChange={(e) => setMapFrom(e.target.value)} placeholder="File header" />
        <Select label="To field" value={mapTo} onChange={(e) => setMapTo(e.target.value)}>
          <option value="product_name">product_name</option>
          <option value="variant_sku">variant_sku</option>
          <option value="brand">brand</option>
          <option value="category">category</option>
          <option value="price">price</option>
        </Select>
        <Button disabled={busy || !file} onClick={() => void upload()}>
          Validate file
        </Button>
      </div>

      {job ? (
        <div className="space-y-3">
          <p>
            Status: <strong>{job.status}</strong>
            {job.queue_note ? ` — ${job.queue_note}` : ""}
          </p>
          <p className="text-sm">
            Rows {job.summary.rows ?? job.total}. Create {job.summary.products_to_create ?? 0}. Update{" "}
            {job.summary.products_to_update ?? 0}. Price changes {job.summary.price_changes ?? 0}. Invalid{" "}
            {job.failed}.
          </p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm" aria-label="Import preview">
              <thead>
                <tr>
                  <th className="px-2 py-1 text-left">Row</th>
                  <th className="px-2 py-1 text-left">Group</th>
                  <th className="px-2 py-1 text-left">Name</th>
                  <th className="px-2 py-1 text-left">Action</th>
                  <th className="px-2 py-1 text-left">Variants</th>
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row) => (
                  <tr key={`${row.line}-${row.product_group}`}>
                    <td className="px-2 py-1">{row.line}</td>
                    <td className="px-2 py-1">{row.product_group}</td>
                    <td className="px-2 py-1">{row.product_name}</td>
                    <td className="px-2 py-1">{row.action}</td>
                    <td className="px-2 py-1">{row.variants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>
              Previous preview page
            </Button>
            <Button variant="secondary" disabled={(page + 1) * PAGE_SIZE >= (job.preview.length)} onClick={() => setPage((current) => current + 1)}>
              Next preview page
            </Button>
          </div>
          {job.errors.length > 0 ? (
            <ul aria-label="Import errors">
              {job.errors.slice(0, 20).map((error, index) => (
                <li key={`${error.row}-${error.code}-${index}`}>
                  Row {error.row}, {error.column}: {error.message}
                </li>
              ))}
            </ul>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={acknowledge} onChange={(e) => setAcknowledge(e.target.checked)} />
            I confirm this import, including any price changes
          </label>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy || job.status !== "ready" || !acknowledge} onClick={() => void runImport()}>
              Run import
            </Button>
            <Button variant="secondary" onClick={() => void refresh()}>
              Refresh status
            </Button>
            <Button
              variant="secondary"
              onClick={() => void catalogImportErrors(job.id).then((res) => saveText(res.data.filename, res.data.content))}
            >
              Download error report
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-3 border-t border-[var(--color-border)] pt-4">
        <Select label="Export format" value={format} onChange={(e) => setFormat(e.target.value as "csv" | "xlsx")}>
          <option value="csv">CSV</option>
          <option value="xlsx">XLSX</option>
        </Select>
        <Select label="Publication" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Any status</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </Select>
        <Button
          onClick={() =>
            void exportCatalog({
              format,
              ...(statusFilter ? { status: statusFilter } : {}),
              ...(selectedIds.length > 0 ? { ids: selectedIds } : {}),
            }).then((res) => saveText(res.data.filename, res.data.content, res.data.encoding === "base64"))
          }
        >
          Export {selectedIds.length > 0 ? "selected products" : "products"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => void catalogImportHistory().then((res) => setHistory(res.data))}
        >
          Load import history
        </Button>
      </div>
      {history.length > 0 ? (
        <ul aria-label="Import history">
          {history.map((item) => (
            <li key={item.id}>
              {item.filename} — {item.status}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
