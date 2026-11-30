import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  approveAiSuggestion,
  assignConversation,
  getConversation,
  handoffConversation,
  rejectAiSuggestion,
  sendConversationMessage,
  setConversationAiMode,
  type CrmConversation,
} from "@/services/crm";

export function ConversationWorkspacePage() {
  const { conversationId = "" } = useParams();
  const { user } = useAuth();
  const { pushToast } = useUi();
  const [conv, setConv] = useState<CrmConversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState("");
  const [aiMode, setAiMode] = useState("approval_required");
  const [assignTo, setAssignTo] = useState("");
  const [pendingSuggestion, setPendingSuggestion] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!conversationId) return;
    setLoading(true);
    try {
      const res = await getConversation(conversationId);
      setConv(res.data);
      setAiMode(res.data.ai_mode ?? "approval_required");
    } catch (err) {
      pushToast({ title: "Conversation load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [conversationId, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading conversation…" />
      </div>
    );
  }

  if (!conv) {
    return (
      <div className="surface-panel p-6 text-sm">
        Not found. <Link to="/customers/inbox">Back</Link>
      </div>
    );
  }

  const suggestions = conv.ai_suggestions ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Inbox", to: "/customers/inbox" },
          { label: `#${conv.id}` },
        ]}
        title="Conversation workspace"
        description="History, AI reply approval, assignment, and handoff."
        actions={
          <>
            <StatusBadge status={conv.status} />
            <StatusBadge status={conv.ai_mode} />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <section className="surface-panel space-y-3 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Messages</h2>
          <div className="max-h-[28rem] space-y-2 overflow-y-auto">
            {(conv.messages ?? []).map((m) => (
              <div
                key={m.id}
                className={`rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 text-sm ${
                  m.direction === "outbound" ? "bg-[var(--color-soft-violet)]/40" : ""
                }`}
              >
                <div className="mb-1 flex gap-2 text-xs text-muted">
                  <span>{m.author_type ?? m.direction}</span>
                  <span>{m.created_at ? new Date(m.created_at).toLocaleString() : ""}</span>
                </div>
                <p>{m.body}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Input
              label="Reply"
              className="min-w-[16rem] flex-1"
              value={reply}
              onChange={(e) => setReply(e.target.value)}
            />
            <div className="flex items-end">
              <Button
                disabled={busy || !reply.trim()}
                onClick={() =>
                  void (async () => {
                    setBusy(true);
                    try {
                      await sendConversationMessage(conv.id, reply.trim());
                      setReply("");
                      await load();
                    } catch (err) {
                      pushToast({ title: "Send failed", description: errorMessage(err), tone: "error" });
                    } finally {
                      setBusy(false);
                    }
                  })()
                }
              >
                Send
              </Button>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="surface-panel space-y-3 p-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">AI reply approval</h2>
            {suggestions.length === 0 ? (
              <p className="text-sm text-muted">No pending suggestions.</p>
            ) : (
              suggestions.map((s) => (
                <div key={s.id} className="space-y-2 rounded border border-[var(--color-border)] p-2 text-sm">
                  <StatusBadge status={s.status} />
                  <p>{s.suggested_body ?? s.body}</p>
                  <div className="flex gap-2">
                    <Button className="!py-1 text-xs" onClick={() => setPendingSuggestion(s.id)}>
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      className="!py-1 text-xs"
                      onClick={() =>
                        void rejectAiSuggestion(s.id, "Rejected by agent")
                          .then(() => load())
                          .catch((err) =>
                            pushToast({
                              title: "Reject failed",
                              description: errorMessage(err),
                              tone: "error",
                            }),
                          )
                      }
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))
            )}
            <Select label="AI mode" value={aiMode} onChange={(e) => setAiMode(e.target.value)}>
              <option value="automatic">Automatic</option>
              <option value="approval_required">Approval required</option>
              <option value="human_only">Human only</option>
            </Select>
            <Button
              variant="secondary"
              onClick={() =>
                void setConversationAiMode(conv.id, aiMode)
                  .then(() => load())
                  .catch((err) =>
                    pushToast({ title: "AI mode failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Update AI mode
            </Button>
          </section>

          <section className="surface-panel space-y-3 p-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Assignment</h2>
            <Input
              label="Staff user ID"
              value={assignTo}
              onChange={(e) => setAssignTo(e.target.value)}
              hint={user ? `You are #${user.id}` : undefined}
            />
            <Button
              onClick={() =>
                void assignConversation(conv.id, Number(assignTo || user?.id))
                  .then(() => {
                    pushToast({ title: "Assigned", tone: "success" });
                    return load();
                  })
                  .catch((err) =>
                    pushToast({ title: "Assign failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Assign
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                void handoffConversation(conv.id, Number(assignTo || user?.id), "Agent handoff")
                  .then(() => load())
                  .catch((err) =>
                    pushToast({ title: "Handoff failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Handoff
            </Button>
          </section>

          <section className="surface-panel space-y-2 p-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Audit</h2>
            <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-muted">
              {(conv.audit_logs ?? []).map((a, i) => (
                <li key={i}>
                  {a.action} {a.note} {a.created_at ? new Date(a.created_at).toLocaleString() : ""}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={pendingSuggestion != null}
        title="Approve AI reply?"
        message="Approved suggestion is sent as an outbound agent message."
        confirmLabel="Approve & send"
        onCancel={() => setPendingSuggestion(null)}
        onConfirm={() => {
          const id = pendingSuggestion;
          setPendingSuggestion(null);
          if (id == null) return;
          void approveAiSuggestion(id)
            .then(() => {
              pushToast({ title: "AI reply approved", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Approve failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
