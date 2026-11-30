import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import {
  assignTicket,
  closeTicket,
  escalateTicket,
  getTicket,
  replyTicket,
  resolveTicket,
  type SupportTicket,
} from "@/services/crm";

export function TicketDetailPage() {
  const { ticketId = "" } = useParams();
  const { user } = useAuth();
  const { pushToast } = useUi();
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [staffId, setStaffId] = useState("");
  const [confirm, setConfirm] = useState<"resolve" | "close" | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!ticketId) return;
    setLoading(true);
    try {
      const res = await getTicket(ticketId);
      setTicket(res.data);
    } catch (err) {
      pushToast({ title: "Ticket load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [ticketId, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading ticket…" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="surface-panel p-6 text-sm">
        Not found. <Link to="/customers/support">Back</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[
          { label: "Support", to: "/customers/support" },
          { label: `#${ticket.id}` },
        ]}
        title={ticket.subject}
        description="Ticket thread with assign / escalate / resolve / close."
        actions={<StatusBadge status={ticket.status} />}
      />
      <section className="surface-panel max-h-[24rem] space-y-2 overflow-y-auto p-4">
        {(ticket.messages ?? []).map((m) => (
          <div key={m.id} className="rounded border border-[var(--color-border)] p-3 text-sm">
            <div className="mb-1 text-xs text-muted">
              {m.author_type}
              {m.is_internal ? " · internal" : ""} ·{" "}
              {m.created_at ? new Date(m.created_at).toLocaleString() : ""}
            </div>
            <p>{m.body}</p>
          </div>
        ))}
      </section>
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
        <Input label="Reply" value={body} onChange={(e) => setBody(e.target.value)} />
        <div className="flex items-end gap-2">
          <Button
            disabled={busy || !body.trim()}
            onClick={() =>
              void (async () => {
                setBusy(true);
                try {
                  await replyTicket(ticket.id, body.trim());
                  setBody("");
                  await load();
                } catch (err) {
                  pushToast({ title: "Reply failed", description: errorMessage(err), tone: "error" });
                } finally {
                  setBusy(false);
                }
              })()
            }
          >
            Reply
          </Button>
          <Button
            variant="ghost"
            disabled={busy || !body.trim()}
            onClick={() =>
              void replyTicket(ticket.id, body.trim(), true)
                .then(() => {
                  setBody("");
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Internal note failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Internal note
          </Button>
        </div>
        <Input
          label="Staff user ID"
          value={staffId}
          onChange={(e) => setStaffId(e.target.value)}
          hint={user ? `You #${user.id}` : undefined}
        />
        <div className="flex flex-wrap items-end gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              void assignTicket(ticket.id, Number(staffId || user?.id))
                .then(() => load())
                .catch((err) =>
                  pushToast({ title: "Assign failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Assign
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              void escalateTicket(ticket.id, Number(staffId || user?.id), "Escalated from admin")
                .then(() => load())
                .catch((err) =>
                  pushToast({ title: "Escalate failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Escalate
          </Button>
          <Button onClick={() => setConfirm("resolve")}>Resolve</Button>
          <Button variant="danger" onClick={() => setConfirm("close")}>
            Close
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm != null}
        title={confirm === "resolve" ? "Resolve ticket?" : "Close ticket?"}
        message="Explicit status transition."
        confirmLabel="Confirm"
        danger={confirm === "close"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const action = confirm;
          setConfirm(null);
          if (!action) return;
          void (action === "resolve" ? resolveTicket(ticket.id) : closeTicket(ticket.id))
            .then(() => {
              pushToast({ title: `Ticket ${action}d`, tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: `${action} failed`, description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
