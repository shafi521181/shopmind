import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Drawer } from "@/components/ui/Drawer";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useUi } from "@/context/UiContext";
import { toMinor } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatMinor } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  deactivateGiftCard,
  getGiftCardLedger,
  issueGiftCard,
  listGiftCards,
  type GiftCard,
} from "@/services/marketing";

export function GiftCardsPage() {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<GiftCard[]>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [userId, setUserId] = useState("");
  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [ledger, setLedger] = useState<{
    gift_card: GiftCard;
    entries: Array<Record<string, unknown>>;
  } | null>(null);
  const [deactivating, setDeactivating] = useState<GiftCard | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page) };
      if (status) params.status = status;
      const res = await listGiftCards(params);
      const p = unwrapPaginator<GiftCard>(res);
      setRows(p.rows);
      setMeta(p.meta);
    } catch (err) {
      pushToast({ title: "Gift cards load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, status]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const columns: Column<GiftCard>[] = [
    { id: "id", header: "ID", cell: (r) => `#${r.id}` },
    { id: "prefix", header: "Code", cell: (r) => (r.code_prefix ? `${r.code_prefix}••••` : "—") },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      id: "balance",
      header: "Balance",
      cell: (r) => formatMinor(r.balance_amount_minor ?? r.initial_amount_minor),
    },
    {
      id: "user",
      header: "Issued to",
      cell: (r) =>
        r.recipient
          ? `${r.recipient.name ?? "User"} (${r.recipient.email ?? r.issued_to_user_id})`
          : r.issued_to_user_id ?? "Bearer",
    },
    {
      id: "expires",
      header: "Expires",
      cell: (r) => (r.expires_at ? new Date(r.expires_at).toLocaleDateString() : "Never"),
    },
    {
      id: "actions",
      header: "Actions",
      cell: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant="secondary"
            className="!px-2 !py-1 text-xs"
            onClick={() =>
              void getGiftCardLedger(r.id)
                .then((res) => setLedger(res.data))
                .catch((err) =>
                  pushToast({ title: "Ledger failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Ledger
          </Button>
          {r.status === "active" ? (
            <Button
              variant="danger"
              className="!px-2 !py-1 text-xs"
              onClick={() => setDeactivating(r)}
            >
              Deactivate
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Loyalty", to: "/growth/loyalty" }, { label: "Gift cards" }]}
        title="Gift cards"
        description="Issue cards once — plaintext code is shown only at creation. Inspect redemptions or deactivate unused cards."
        actions={
          <Select
            label="Status"
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="redeemed">Redeemed</option>
            <option value="disabled">Disabled</option>
          </Select>
        }
      />

      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input
          label="Amount (BDT)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <Input
          label="Issued to user ID (optional)"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        />
        <div className="flex items-end">
          <Button
            className="w-full"
            disabled={!amount}
            onClick={() =>
              void issueGiftCard({
                amount_minor: toMinor(amount),
                issued_to_user_id: userId ? Number(userId) : undefined,
              })
                .then((res) => {
                  setPlaintext(res.data.plaintext_code);
                  pushToast({ title: "Gift card issued", tone: "success" });
                  return load();
                })
                .catch((err) =>
                  pushToast({ title: "Issue failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Issue card
          </Button>
        </div>
        {plaintext ? (
          <p className="md:col-span-3 rounded border border-[var(--color-border)] bg-[var(--color-surface-low)] p-3 text-sm">
            Plaintext code (copy now — never recoverable):{" "}
            <span className="font-mono font-semibold">{plaintext}</span>
          </p>
        ) : null}
      </div>

      <DataTable
        columns={columns}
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
      />

      <Drawer
        open={ledger != null}
        onClose={() => setLedger(null)}
        title={ledger ? `Gift Card #${ledger.gift_card.id} Ledger` : "Gift Card Ledger"}
      >
        {ledger ? (
          <div className="space-y-3 text-sm">
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-low)] p-3">
              <p>Balance: {formatMinor(ledger.gift_card.balance_amount_minor)}</p>
              <p className="text-xs text-muted">Status: {ledger.gift_card.status}</p>
            </div>
            {ledger.entries.length === 0 ? (
              <p className="text-xs text-muted">No redemption or adjustment entries yet.</p>
            ) : (
              <ul className="space-y-2">
                {ledger.entries.map((tx, idx) => (
                  <li key={String(tx.id ?? idx)} className="rounded border border-[var(--color-border)] p-2.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{String(tx.type ?? "entry")}</span>
                      <span>{formatMinor(Number(tx.amount_minor ?? 0))}</span>
                    </div>
                    <p className="text-muted">
                      {tx.created_at ? new Date(String(tx.created_at)).toLocaleString() : "—"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={deactivating != null}
        title="Deactivate gift card?"
        message={
          deactivating
            ? `Deactivate gift card #${deactivating.id} (remaining balance ${formatMinor(deactivating.balance_amount_minor)})?`
            : ""
        }
        confirmLabel="Deactivate"
        danger
        onCancel={() => setDeactivating(null)}
        onConfirm={() => {
          if (!deactivating) return;
          const id = deactivating.id;
          setDeactivating(null);
          void deactivateGiftCard(id)
            .then(() => {
              pushToast({ title: "Gift card deactivated", tone: "success" });
              return load();
            })
            .catch((err) =>
              pushToast({ title: "Deactivate failed", description: errorMessage(err), tone: "error" }),
            );
        }}
      />
    </div>
  );
}
