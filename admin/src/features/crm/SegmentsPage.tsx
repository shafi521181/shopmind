import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  addSegmentMember,
  createSegment,
  evaluateSegment,
  listSegments,
  type CrmSegment,
} from "@/services/crm";

export function SegmentsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("crm.manage");
  const [rows, setRows] = useState<CrmSegment[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [memberUserId, setMemberUserId] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await listSegments();
      setRows(unwrapList<CrmSegment>(res.data));
    } catch (err) {
      pushToast({ title: "Segments load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<CrmSegment>[] = [
    {
      id: "name",
      header: "Segment",
      sortable: true,
      filterable: true,
      sortValue: (r) => r.name,
      filterValue: (r) => r.name,
      cell: (r) => (
        <button type="button" className="font-medium text-[var(--color-ai-violet)]" onClick={() => setSelectedId(r.id)}>
          {r.name}
        </button>
      ),
    },
    { id: "code", header: "Code", cell: (r) => r.code ?? "—" },
    { id: "dynamic", header: "Dynamic", cell: (r) => (r.is_dynamic ? "Yes" : "No") },
    {
      id: "actions",
      header: "Actions",
      cell: (r) =>
        canManage ? (
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            onClick={() =>
              void evaluateSegment(r.id)
                .then((res) =>
                  pushToast({
                    title: "Segment evaluated",
                    description: JSON.stringify(res.data).slice(0, 120),
                    tone: "success",
                  }),
                )
                .catch((err) =>
                  pushToast({ title: "Evaluate failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Evaluate
          </Button>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Customers", to: "/customers" }, { label: "Segments" }]}
        title="Customer segmentation"
        description="Rule-based segments for CRM targeting. Marketing still requires consent."
      />
      {canManage ? (
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Code" value={code} onChange={(e) => setCode(e.target.value)} />
          <div className="flex items-end md:col-span-2">
            <Button
              className="w-full"
              disabled={!name}
              onClick={() =>
                void createSegment({
                  name,
                  code: code || undefined,
                  rules: [{ field: "lifecycle_stage", op: "eq", value: "active" }],
                  is_dynamic: true,
                })
                  .then(() => {
                    setName("");
                    setCode("");
                    pushToast({ title: "Segment created", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Create segment
            </Button>
          </div>
        </div>
      ) : null}
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />
      {canManage && selectedId != null ? (
        <div className="surface-panel flex flex-wrap items-end gap-2 p-4">
          <Input
            label={`Add member to segment #${selectedId}`}
            value={memberUserId}
            onChange={(e) => setMemberUserId(e.target.value)}
            placeholder="User ID"
          />
          <Button
            onClick={() =>
              void addSegmentMember(selectedId, Number(memberUserId))
                .then(() => pushToast({ title: "Member added", tone: "success" }))
                .catch((err) =>
                  pushToast({ title: "Add member failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Add member
          </Button>
        </div>
      ) : null}
    </div>
  );
}
