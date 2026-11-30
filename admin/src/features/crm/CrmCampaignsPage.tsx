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
  activateCrmCampaign,
  createCrmCampaign,
  getCrmCampaignReadiness,
  listCrmCampaigns,
  listSegments,
  pauseCrmCampaign,
  type CrmCampaignReadiness,
  type CrmEmailCampaign,
  type CrmSegment,
} from "@/services/crm";

export function CrmCampaignsPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canManage = hasPermission("crm.manage");
  const [rows, setRows] = useState<CrmEmailCampaign[]>([]);
  const [segments, setSegments] = useState<CrmSegment[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [segmentId, setSegmentId] = useState("");
  const [readiness, setReadiness] = useState<CrmCampaignReadiness | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [campaignsRes, segmentsRes] = await Promise.all([
        listCrmCampaigns(),
        canManage ? listSegments() : Promise.resolve({ data: [] as CrmSegment[] }),
      ]);
      setRows(unwrapList<CrmEmailCampaign>(campaignsRes.data));
      setSegments(unwrapList<CrmSegment>(segmentsRes.data));
    } catch (err) {
      pushToast({ title: "Campaigns load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<CrmEmailCampaign>[] = [
    { id: "name", header: "Campaign", cell: (r) => r.name },
    { id: "status", header: "Status", cell: (r) => r.status },
    {
      id: "counts",
      header: "Sent / Suppressed / Failed",
      cell: (r) => `${r.sent_count ?? 0} / ${r.suppressed_count ?? 0} / ${r.failed_count ?? 0}`,
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            onClick={() =>
              void getCrmCampaignReadiness(r.id)
                .then((res) => setReadiness(res.data))
                .catch((err) =>
                  pushToast({ title: "Readiness failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Preview
          </Button>
          {canManage ? (
            <>
              <Button
                variant="secondary"
                className="!px-2 !py-1 text-xs"
                onClick={() =>
                  void activateCrmCampaign(r.id)
                    .then(() => {
                      pushToast({ title: "Campaign activated (mock queue)", tone: "success" });
                      void load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Activate failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Activate
              </Button>
              <Button
                variant="ghost"
                className="!px-2 !py-1 text-xs"
                onClick={() =>
                  void pauseCrmCampaign(r.id)
                    .then(() => {
                      pushToast({ title: "Campaign paused", tone: "success" });
                      void load();
                    })
                    .catch((err) =>
                      pushToast({ title: "Pause failed", description: errorMessage(err), tone: "error" }),
                    )
                }
              >
                Pause
              </Button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="CRM email campaigns"
        description="Consent-aware first-party sends. Default transport is mock — no real SMTP. Delivery counts come from recipient rows only (no invented opens/clicks)."
      />

      {canManage ? (
        <form
          className="grid max-w-2xl gap-3 rounded-2xl border border-[var(--color-border)] bg-white p-4"
          onSubmit={(e) => {
            e.preventDefault();
            void createCrmCampaign({
              name,
              subject,
              body_text: body,
              customer_segment_id: segmentId ? Number(segmentId) : null,
            })
              .then(() => {
                setName("");
                setSubject("");
                setBody("");
                pushToast({ title: "Campaign drafted", tone: "success" });
                void load();
              })
              .catch((err) =>
                pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
              );
          }}
        >
          <h2 className="font-semibold">New draft</h2>
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          <label className="text-sm font-medium">
            Body
            <textarea
              className="mt-1 min-h-24 w-full rounded-xl border border-[var(--color-border)] px-3 py-2"
              value={body}
              required
              onChange={(e) => setBody(e.target.value)}
            />
          </label>
          <label className="text-sm font-medium">
            Segment (optional)
            <select
              className="mt-1 w-full rounded-xl border border-[var(--color-border)] px-3 py-2"
              value={segmentId}
              onChange={(e) => setSegmentId(e.target.value)}
            >
              <option value="">All customers (still consent-filtered)</option>
              {segments.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit">Save draft</Button>
        </form>
      ) : null}

      {loading ? (
        <p className="text-sm text-[var(--color-muted)]">Loading campaigns…</p>
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(r) => String(r.id)} emptyTitle="No CRM campaigns" />
      )}

      {readiness ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-white p-4 text-sm">
          <h3 className="font-semibold">Campaign #{readiness.campaign_id} readiness</h3>
          <p className="mt-1">Status: {readiness.status}</p>
          <p>
            Eligible: {readiness.audience?.eligible_count ?? "—"} · Excluded:{" "}
            {readiness.audience?.excluded_count ?? "—"} · Transport: {readiness.audience?.transport_mode ?? "—"}
          </p>
          <p className="mt-1 text-[var(--color-muted)]">
            Exclusions: {JSON.stringify(readiness.audience?.exclusions ?? {})}
          </p>
          <p className="mt-1">
            Delivery counts: {JSON.stringify(readiness.delivery?.counts ?? {})}. Opens/clicks:{" "}
            {readiness.delivery?.metric_quality?.opens ?? "unavailable"}.
          </p>
        </div>
      ) : null}
    </div>
  );
}
