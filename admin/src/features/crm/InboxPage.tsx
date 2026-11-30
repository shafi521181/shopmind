import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  fetchCrmChannelReadiness,
  listConversations,
  type CrmChannelReadinessReport,
  type CrmConversation,
} from "@/services/crm";

export function InboxPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<CrmConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const [readiness, setReadiness] = useState<CrmChannelReadinessReport | null>(null);

  async function load() {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (channel) params.channel = channel;
      if (status) params.status = status;
      const res = await listConversations(params);
      setRows(unwrapList<CrmConversation>(res.data));
    } catch (err) {
      pushToast({ title: "Inbox load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
    void fetchCrmChannelReadiness()
      .then((res) => setReadiness(res.data))
      .catch(() => setReadiness(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const columns: Column<CrmConversation>[] = [
    {
      id: "id",
      header: "Conversation",
      cell: (r) => (
        <Link className="font-medium text-[var(--color-ai-violet)]" to={`/customers/inbox/${r.id}`}>
          #{r.id}
        </Link>
      ),
    },
    { id: "channel", header: "Channel", cell: (r) => r.channel ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "ai", header: "AI mode", cell: (r) => <StatusBadge status={r.ai_mode ?? "—"} /> },
    {
      id: "customer",
      header: "Customer",
      cell: (r) => r.user?.email ?? r.user_id ?? "—",
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Customers", to: "/customers" }, { label: "Inbox" }]}
        title="Omnichannel inbox"
        description="Website, WhatsApp, Messenger, Instagram, and email threads with AI approval modes."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Select label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)}>
          <option value="">All</option>
          <option value="website">Website</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="messenger">Messenger</option>
          <option value="instagram">Instagram</option>
          <option value="email">Email</option>
        </Select>
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="closed">Closed</option>
        </Select>
        <div className="flex items-end">
          <Button className="w-full" onClick={() => void load()}>
            Filter
          </Button>
        </div>
      </div>
      <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} loading={loading} />
    </div>
  );
}
