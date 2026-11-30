import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  approveAiSuggestion,
  listAiApprovals,
  listAiCatalogDrafts,
  rejectAiSuggestion,
  type AiCatalogDraft,
  type AiSuggestion,
} from "@/services/ai-ops";

export function AiApprovalsPage() {
  const { pushToast } = useUi();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: "suggestions" | "catalog" = searchParams.get("tab") === "catalog" ? "catalog" : "suggestions";
  const setTab = (next: "suggestions" | "catalog") =>
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "catalog") params.set("tab", "catalog");
        else params.delete("tab");
        return params;
      },
      { replace: true },
    );
  const [rows, setRows] = useState<AiSuggestion[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("pending");

  const [drafts, setDrafts] = useState<AiCatalogDraft[]>([]);
  const [draftMeta, setDraftMeta] = useState<ServerMeta | null>(null);
  const [draftPage, setDraftPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AiSuggestion | null>(null);
  const [editedBody, setEditedBody] = useState("");
  const [pendingReject, setPendingReject] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === "suggestions") {
        const params: Record<string, string> = { page: String(page) };
        if (status) params.status = status;
        const res = await listAiApprovals(params);
        const p = unwrapPaginator<AiSuggestion>(res);
        setRows(p.rows);
        setMeta(p.meta);
      } else {
        const res = await listAiCatalogDrafts({ page: String(draftPage) });
        const p = unwrapPaginator<AiCatalogDraft>(res);
        setDrafts(p.rows);
        setDraftMeta(p.meta);
      }
    } catch (err) {
      pushToast({ title: "Approvals load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [draftPage, page, pushToast, status, tab]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const suggestionCols: Column<AiSuggestion>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "body",
      header: "Suggested reply",
      cell: (r) => (r.suggested_body ?? r.body ?? "—").slice(0, 180),
    },
    {
      id: "actions",
      header: "Review",
      cell: (r) => (
        <div className="flex gap-1.5">
          {r.status === "pending" ? (
            <>
              <Button
                className="!px-2 !py-1 text-xs"
                onClick={() => {
                  setEditing(r);
                  setEditedBody(r.suggested_body ?? r.body ?? "");
                }}
              >
                Review & Approve
              </Button>
              <Button
                variant="danger"
                className="!px-2 !py-1 text-xs"
                onClick={() => setPendingReject(r.id)}
              >
                Reject
              </Button>
            </>
          ) : (
            <span className="text-xs text-muted">Decided</span>
          )}
        </div>
      ),
    },
  ];

  const draftCols: Column<AiCatalogDraft>[] = [
    {
      id: "name",
      header: "Product",
      cell: (r) => (
        <Link className="font-medium text-[var(--color-ai-violet)] hover:underline" to={`/commerce/catalog/products/${r.id}`}>
          {r.name}
        </Link>
      ),
    },
    { id: "status", header: "AI content status", cell: (r) => <StatusBadge status={r.ai_content_status} /> },
    {
      id: "desc",
      header: "Description draft",
      cell: (r) => (r.ai_description_draft ? r.ai_description_draft.slice(0, 120) : "—"),
    },
    {
      id: "seo",
      header: "SEO draft",
      cell: (r) => (r.ai_seo_draft ? r.ai_seo_draft.slice(0, 80) : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Approvals" }]}
        title="AI content approval queue"
        description="Human-in-the-loop review for AI support replies and AI-drafted catalog descriptions/SEO."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <Button
              variant={tab === "suggestions" ? "primary" : "secondary"}
              onClick={() => setTab("suggestions")}
            >
              Support reply drafts
            </Button>
            <Button
              variant={tab === "catalog" ? "primary" : "secondary"}
              onClick={() => setTab("catalog")}
            >
              Catalog AI drafts
            </Button>
            {tab === "suggestions" ? (
              <Select
                label="Status"
                value={status}
                onChange={(e) => {
                  setPage(1);
                  setStatus(e.target.value);
                }}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </Select>
            ) : null}
          </div>
        }
      />

      {tab === "suggestions" ? (
        <DataTable
          columns={suggestionCols}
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
          emptyTitle="No AI reply suggestions in queue"
          emptyDescription="Staff-assisted support draft replies appear here for human sign-off."
        />
      ) : (
        <DataTable
          columns={draftCols}
          rows={drafts}
          rowKey={(r) => r.id}
          loading={loading}
          server={
            draftMeta
              ? {
                  page: draftMeta.current_page,
                  pageCount: draftMeta.last_page,
                  total: draftMeta.total,
                  pageSize: draftMeta.per_page,
                  onPageChange: setDraftPage,
                }
              : undefined
          }
          emptyTitle="No AI catalog drafts"
          emptyDescription="Generate AI product drafts inside the Product Editor to review them here."
        />
      )}

      <Modal
        open={editing != null}
        onClose={() => setEditing(null)}
        title={editing ? `Approve AI Suggestion #${editing.id}` : "Approve suggestion"}
      >
        <div className="space-y-3">
          <p className="text-xs text-muted">
            Edit or confirm the AI-drafted response before approving it for customer delivery.
          </p>
          <textarea
            aria-label="Edited AI reply body"
            className="min-h-[120px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 text-sm"
            value={editedBody}
            onChange={(e) => setEditedBody(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!editing) return;
                const id = editing.id;
                setEditing(null);
                void approveAiSuggestion(id, editedBody)
                  .then(() => {
                    pushToast({ title: "AI suggestion approved", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Approve failed", description: errorMessage(err), tone: "error" }),
                  );
              }}
            >
              Approve & save
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={pendingReject != null}
        title="Reject AI suggestion?"
        message="The draft will not be sent to the customer."
        confirmLabel="Reject"
        danger
        onCancel={() => setPendingReject(null)}
        onConfirm={() => {
          if (pendingReject == null) return;
          const id = pendingReject;
          setPendingReject(null);
          void rejectAiSuggestion(id, "Rejected by admin")
            .then(() => {
              pushToast({ title: "Suggestion rejected", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Reject failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
