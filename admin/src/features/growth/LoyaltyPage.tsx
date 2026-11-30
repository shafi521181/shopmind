import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { useUi } from "@/context/UiContext";
import { toMinor } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatMinor } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  creditStore,
  earnLoyalty,
  getRewardsConfig,
  listLoyaltyAccounts,
  listStoreCreditAccounts,
  updateRewardsConfig,
  type LoyaltyAccountRow,
  type RewardsConfig,
  type StoreCreditAccountRow,
} from "@/services/marketing";

export function LoyaltyPage() {
  const { pushToast } = useUi();
  const [config, setConfig] = useState<RewardsConfig | null>(null);
  const [savingCfg, setSavingCfg] = useState(false);

  const [loyaltyRows, setLoyaltyRows] = useState<LoyaltyAccountRow[]>([]);
  const [loyaltyMeta, setLoyaltyMeta] = useState<ServerMeta | null>(null);
  const [loyaltyPage, setLoyaltyPage] = useState(1);

  const [creditRows, setCreditRows] = useState<StoreCreditAccountRow[]>([]);
  const [creditMeta, setCreditMeta] = useState<ServerMeta | null>(null);
  const [creditPage, setCreditPage] = useState(1);
  const [loadingTables, setLoadingTables] = useState(true);

  const [earn, setEarn] = useState({
    user_id: "",
    points: "100",
    reference_type: "admin_adjustment",
    reference_id: "1",
  });
  const [credit, setCredit] = useState({
    user_id: "",
    amount_major: "",
    reference_type: "admin_credit",
    reference_id: "1",
  });

  const loadAll = useCallback(async () => {
    setLoadingTables(true);
    try {
      const [cfgRes, loyRes, credRes] = await Promise.all([
        getRewardsConfig(),
        listLoyaltyAccounts({ page: String(loyaltyPage) }),
        listStoreCreditAccounts({ page: String(creditPage) }),
      ]);
      setConfig(cfgRes.data);
      const l = unwrapPaginator<LoyaltyAccountRow>(loyRes);
      setLoyaltyRows(l.rows);
      setLoyaltyMeta(l.meta);
      const c = unwrapPaginator<StoreCreditAccountRow>(credRes);
      setCreditRows(c.rows);
      setCreditMeta(c.meta);
    } catch (err) {
      pushToast({ title: "Loyalty load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoadingTables(false);
    }
  }, [creditPage, loyaltyPage, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => loadAll());
  }, [loadAll]);

  const loyaltyCols: Column<LoyaltyAccountRow>[] = [
    {
      id: "customer",
      header: "Customer",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.user?.name ?? `User #${r.user_id}`}</p>
          <p className="text-xs text-muted">{r.user?.email ?? "—"}</p>
        </div>
      ),
    },
    { id: "tier", header: "Tier", cell: (r) => <Badge tone="neutral">{r.tier ?? "standard"}</Badge> },
    { id: "bal", header: "Points balance", cell: (r) => formatCount(r.points_balance) },
    { id: "life", header: "Lifetime earned", cell: (r) => formatCount(r.lifetime_points) },
  ];

  const creditCols: Column<StoreCreditAccountRow>[] = [
    {
      id: "customer",
      header: "Customer",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.user?.name ?? `User #${r.user_id}`}</p>
          <p className="text-xs text-muted">{r.user?.email ?? "—"}</p>
        </div>
      ),
    },
    {
      id: "balance",
      header: "Store credit",
      cell: (r) => (
        <span className="font-semibold tabular-nums">
          {formatMinor(r.balance_amount_minor, r.currency_code ?? "BDT")}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth" }, { label: "Loyalty" }]}
        title="Loyalty, store credit & rewards rules"
        description="Configure earn/burn rates, referral points, and post idempotent staff ledger adjustments."
      />

      {config ? (
        <form
          className="surface-panel grid gap-3 p-4 md:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            setSavingCfg(true);
            void updateRewardsConfig(config)
              .then((res) => {
                setConfig(res.data);
                pushToast({ title: "Rewards configuration saved", tone: "success" });
              })
              .catch((err) =>
                pushToast({ title: "Save failed", description: errorMessage(err), tone: "error" }),
              )
              .finally(() => setSavingCfg(false));
          }}
        >
          <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              Program configuration (persisted in settings)
            </h2>
            <Button type="submit" disabled={savingCfg}>
              {savingCfg ? "Saving…" : "Save program rules"}
            </Button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={config.loyalty_enabled}
              onChange={(e) => setConfig({ ...config, loyalty_enabled: e.target.checked })}
            />
            Loyalty points active
          </label>
          <Input
            label="Points earned per 100 minor"
            type="number"
            min={0}
            value={String(config.points_per_100_minor)}
            onChange={(e) =>
              setConfig({ ...config, points_per_100_minor: Number(e.target.value || 0) })
            }
          />
          <Input
            label="Max redeem cap (bps, 5000 = 50%)"
            type="number"
            min={0}
            max={10000}
            value={String(config.max_redeem_percent_bps)}
            onChange={(e) =>
              setConfig({ ...config, max_redeem_percent_bps: Number(e.target.value || 0) })
            }
          />
          <Input
            label="Minimum redeem points"
            type="number"
            min={0}
            value={String(config.min_redeem_points ?? 100)}
            onChange={(e) =>
              setConfig({ ...config, min_redeem_points: Number(e.target.value || 0) })
            }
          />
          <Input
            label="Point expiry (days)"
            type="number"
            min={1}
            value={String(config.points_expire_days)}
            onChange={(e) =>
              setConfig({ ...config, points_expire_days: Number(e.target.value || 365) })
            }
          />
          <Input
            label="Referral reward points"
            type="number"
            min={0}
            value={String(config.referral_reward_points)}
            onChange={(e) =>
              setConfig({ ...config, referral_reward_points: Number(e.target.value || 0) })
            }
          />
          <Input
            label="Referral min order (minor)"
            type="number"
            min={0}
            value={String(config.referral_min_order_minor)}
            onChange={(e) =>
              setConfig({ ...config, referral_min_order_minor: Number(e.target.value || 0) })
            }
          />
        </form>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
          <h2 className="md:col-span-2 text-sm font-semibold uppercase tracking-wide text-muted">
            Earn loyalty points
          </h2>
          <Input
            label="User ID"
            value={earn.user_id}
            onChange={(e) => setEarn({ ...earn, user_id: e.target.value })}
          />
          <Input
            label="Points"
            type="number"
            value={earn.points}
            onChange={(e) => setEarn({ ...earn, points: e.target.value })}
          />
          <Input
            label="Reference type"
            value={earn.reference_type}
            onChange={(e) => setEarn({ ...earn, reference_type: e.target.value })}
          />
          <Input
            label="Reference ID"
            value={earn.reference_id}
            onChange={(e) => setEarn({ ...earn, reference_id: e.target.value })}
          />
          <div className="md:col-span-2">
            <Button
              disabled={!earn.user_id}
              onClick={() =>
                void earnLoyalty({
                  user_id: Number(earn.user_id),
                  points: Number(earn.points),
                  reference_type: earn.reference_type,
                  reference_id: Number(earn.reference_id),
                  idempotency_key: `earn-${Date.now()}`,
                })
                  .then(() => {
                    pushToast({ title: "Points earned", tone: "success" });
                    return loadAll();
                  })
                  .catch((err) =>
                    pushToast({ title: "Earn failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Earn points
            </Button>
          </div>
        </div>

        <div className="surface-panel grid gap-3 p-4 md:grid-cols-2">
          <h2 className="md:col-span-2 text-sm font-semibold uppercase tracking-wide text-muted">
            Credit store balance
          </h2>
          <Input
            label="User ID"
            value={credit.user_id}
            onChange={(e) => setCredit({ ...credit, user_id: e.target.value })}
          />
          <Input
            label="Amount (BDT)"
            value={credit.amount_major}
            onChange={(e) => setCredit({ ...credit, amount_major: e.target.value })}
          />
          <Input
            label="Reference type"
            value={credit.reference_type}
            onChange={(e) => setCredit({ ...credit, reference_type: e.target.value })}
          />
          <Input
            label="Reference ID"
            value={credit.reference_id}
            onChange={(e) => setCredit({ ...credit, reference_id: e.target.value })}
          />
          <div className="md:col-span-2">
            <Button
              disabled={!credit.user_id || !credit.amount_major}
              onClick={() =>
                void creditStore({
                  user_id: Number(credit.user_id),
                  amount_minor: toMinor(credit.amount_major),
                  reference_type: credit.reference_type,
                  reference_id: Number(credit.reference_id),
                  idempotency_key: `credit-${Date.now()}`,
                })
                  .then(() => {
                    pushToast({ title: "Store credit posted", tone: "success" });
                    return loadAll();
                  })
                  .catch((err) =>
                    pushToast({ title: "Credit failed", description: errorMessage(err), tone: "error" }),
                  )
              }
            >
              Post credit
            </Button>
          </div>
        </div>
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Loyalty accounts</h3>
        <DataTable
          columns={loyaltyCols}
          rows={loyaltyRows}
          rowKey={(r) => r.id}
          loading={loadingTables}
          server={
            loyaltyMeta
              ? {
                  page: loyaltyMeta.current_page,
                  pageCount: loyaltyMeta.last_page,
                  total: loyaltyMeta.total,
                  pageSize: loyaltyMeta.per_page,
                  onPageChange: setLoyaltyPage,
                }
              : undefined
          }
          emptyTitle="No loyalty accounts yet"
          emptyDescription="Accounts appear once customers earn or receive loyalty points."
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Store credit accounts</h3>
        <DataTable
          columns={creditCols}
          rows={creditRows}
          rowKey={(r) => r.id}
          loading={loadingTables}
          server={
            creditMeta
              ? {
                  page: creditMeta.current_page,
                  pageCount: creditMeta.last_page,
                  total: creditMeta.total,
                  pageSize: creditMeta.per_page,
                  onPageChange: setCreditPage,
                }
              : undefined
          }
          emptyTitle="No store credit balances yet"
          emptyDescription="Balances appear when store credit is issued."
        />
      </section>
    </div>
  );
}
