import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CatalogTransferPanel } from "@/features/catalog/CatalogTransferPanel";

const granted = new Set<string>(["catalog.manage"]);
const api = vi.hoisted(() => ({
  downloadCatalogTemplate: vi.fn(async () => ({ data: { filename: "template.csv", content: "product_group", format: "csv", encoding: "utf-8" } })),
  previewCatalogImport: vi.fn(async () => ({
    data: {
      id: "job-1",
      status: "ready",
      filename: "products.csv",
      file_type: "csv",
      mode: "create_only",
      phase: "preview",
      total: 1,
      processed: 0,
      failed: 0,
      summary: { rows: 1, products_to_create: 1, products_to_update: 0, price_changes: 0 },
      preview: [{ line: 2, product_group: "LAMP-1", product_name: "Sample lamp", action: "create", variants: 1 }],
      errors: [],
      started_at: null,
      finished_at: null,
      queue_note: null,
    },
  })),
  executeCatalogImport: vi.fn(async () => ({
    data: {
      id: "job-1",
      status: "completed",
      filename: "products.csv",
      file_type: "csv",
      mode: "create_only",
      phase: "done",
      total: 1,
      processed: 1,
      failed: 0,
      summary: { rows: 1, products_to_create: 1, products_to_update: 0, price_changes: 0 },
      preview: [],
      errors: [],
      started_at: null,
      finished_at: null,
      queue_note: null,
    },
  })),
  getCatalogImport: vi.fn(async () => ({
    data: {
      id: "job-1",
      status: "pending",
      filename: "products.csv",
      file_type: "csv",
      mode: "create_only",
      phase: "queued",
      total: 1,
      processed: 0,
      failed: 0,
      summary: { rows: 1, products_to_create: 1, products_to_update: 0, price_changes: 0 },
      preview: [],
      errors: [],
      started_at: null,
      finished_at: null,
      queue_note: "Queued on the database queue. It stays queued until a worker runs.",
    },
  })),
  catalogImportErrors: vi.fn(async () => ({ data: { filename: "import-errors.csv", content: "row,column" } })),
  catalogImportHistory: vi.fn(async () => ({
    data: [{ id: "job-1", status: "completed", filename: "products.csv", summary: {}, preview: [], errors: [], total: 1, processed: 1, failed: 0, file_type: "csv", mode: "create_only", phase: "done", started_at: null, finished_at: null, queue_note: null }],
  })),
  exportCatalog: vi.fn(async () => ({ data: { filename: "catalog-export.csv", content: "sku", format: "csv", encoding: "utf-8" } })),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ hasPermission: (key: string) => granted.has(key) }),
}));

vi.mock("@/context/UiContext", () => ({
  useUi: () => ({ pushToast: vi.fn() }),
}));

vi.mock("@/services/catalog", () => api);

describe("CatalogTransferPanel", () => {
  beforeEach(() => {
    granted.clear();
    granted.add("catalog.manage");
    URL.createObjectURL = vi.fn(() => "blob:catalog");
    URL.revokeObjectURL = vi.fn();
  });

  it("hides the tools without catalog.manage", () => {
    granted.clear();
    render(<CatalogTransferPanel selectedIds={[]} />);
    expect(screen.getByText("Permission required")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Validate file" })).not.toBeInTheDocument();
  });

  it("previews a file, confirms, and shows the backend status", async () => {
    render(<CatalogTransferPanel selectedIds={[24]} />);
    fireEvent.change(screen.getByLabelText("Spreadsheet"), {
      target: { files: [new File(["sku"], "products.csv", { type: "text/csv" })] },
    });
    fireEvent.change(screen.getByLabelText("Map column"), { target: { value: "title" } });
    fireEvent.click(screen.getByRole("button", { name: "Validate file" }));
    expect(await screen.findByText("Sample lamp")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Import preview" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Run import" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "I confirm this import, including any price changes" }));
    fireEvent.click(screen.getByRole("button", { name: "Run import" }));
    expect(await screen.findByText("completed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Refresh status" }));
    expect(await screen.findByText(/Queued on the database queue/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Download error report" }));
    fireEvent.click(screen.getByRole("button", { name: "Export selected products" }));
    fireEvent.click(screen.getByRole("button", { name: "Load import history" }));
    expect(await screen.findByRole("list", { name: "Import history" })).toHaveTextContent("products.csv");
    expect(api.previewCatalogImport).toHaveBeenCalled();
    expect(api.exportCatalog).toHaveBeenCalledWith(expect.objectContaining({ ids: [24], format: "csv" }));
    expect(api.catalogImportErrors).toHaveBeenCalledWith("job-1");
  });
});
