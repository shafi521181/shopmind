import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { errorMessage } from "@/lib/errors";
import { formatCount } from "@/lib/money";
import {
  fetchForecastMeta,
  generateForecasts,
  listForecasts,
  type DemandForecastMeta,
  type DemandForecastRow,
} from "@/services/forecasting";

function riskTone(risk: string): "success" | "warn" | "danger" | "neutral" {
  if (risk === "high") return "danger";
  if (risk === "medium") return "warn";
  if (risk === "low") return "success";
  return "neutral";
}

export function AiForecastingPage() {
  const { pushToast } = useUi();
  const { hasPermission } = useAuth();
  const canGenerate = hasPermission("ai.manage");

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [meta, setMeta] = useState<DemandForecastMeta | null>(null);
  const [rows, setRows] = useState<DemandForecastRow[]>([]);
  const [q, setQ] = useState("");
  const [risk, setRisk] = useState("");
  const [horizon, setHorizon] = useState("30");
  const [warehouseId, setWarehouseId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, list] = await Promise.all([
        fetchForecastMeta(),
        listForecasts({
          q: q || undefined,
          stockout_risk: risk || undefined,
          horizon_days: horizon ? Number(horizon) : undefined,
          warehouse_id: warehouseId ? Number(warehouseId) : undefined,
          per_page: 50,
        }),
      ]);
      setMeta(m.data);
      setRows(list.data ?? []);
    } catch (err) {
      pushToast({ title: "Forecast load failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [horizon, pushToast, q, risk, warehouseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const kpis = useMemo(() => {
    const high = rows.filter((r) => r.stockout_risk === "high").length;
    const medium = rows.filter((r) => r.stockout_risk === "medium").length;
    const reorder = rows.reduce((sum, r) => sum + (r.suggested_reorder_qty || 0), 0);
    const sparse = rows.filter((r) => r.data_quality !== "ok").length;
    return { high, medium, reorder, sparse };
  }, [rows]);

  async function onGenerate() {
    if (!canGenerate) return;
    setGenerating(true);
    try {
      const res = await generateForecasts({
        sync: true,
        warehouse_id: warehouseId ? Number(warehouseId) : undefined,
      });
      pushToast({
        title: "Forecasts refreshed",
        description: "Advisory only — no inventory or purchase orders changed.",
        tone: "success",
      });
      void res;
      await load();
    } catch (err) {
      pushToast({ title: "Generate failed", description: errorMessage(err), tone: "error" });
    } finally {
      setGenerating(false);
    }
  }

  const columns: Column<DemandForecastRow>[] = [
    {
      id: "product",
      header: "Product / SKU",
      cell: (r) => (
        <div>
          <div className="font-medium">{r.product_name ?? `Product #${r.product_id}`}</div>
          <div className="text-xs text-[color:var(--color-text-muted)]">
            {r.variant_sku ?? r.product_variant_id}
            {r.warehouse_code ? ` · ${r.warehouse_code}` : " · unassigned WH"}
          </div>
        </div>
      ),
    },
    {
      id: "risk",
      header: "Stockout risk",
      cell: (r) => <StatusBadge status={r.stockout_risk} />,
    },
    {
      id: "demand",
      header: "Est. demand",
      cell: (r) => (
        <div>
          <div>{formatCount(r.estimated_demand)} / {r.horizon_days}d</div>
          <div className="text-xs text-[color:var(--color-text-muted)]">
            avg {r.avg_daily_demand.toFixed(2)}/day · {r.eligible_units} eligible units
          </div>
        </div>
      ),
    },
    {
      id: "stock",
      header: "Available / reserved",
      cell: (r) => (
        <div>
          <div>{formatCount(r.available_stock)} avail</div>
          <div className="text-xs text-[color:var(--color-text-muted)]">
            {formatCount(r.reserved_stock)} reserved · {formatCount(r.incoming_stock)} incoming
          </div>
        </div>
      ),
    },
    {
      id: "coverage",
      header: "Coverage",
      cell: (r) => (r.coverage_days == null ? "—" : `${r.coverage_days.toFixed(1)} days`),
    },
    {
      id: "reorder",
      header: "Suggested reorder",
      cell: (r) => (
        <div>
          <div>{formatCount(r.suggested_reorder_qty)}</div>
          <div className="text-xs text-[color:var(--color-text-muted)]">lead {r.lead_time_days}d · advisory</div>
        </div>
      ),
    },
    {
      id: "quality",
      header: "Uncertainty",
      cell: (r) => (
        <div className="max-w-[220px]">
          <Badge tone={riskTone(r.stockout_risk)}>{r.data_quality}</Badge>
          <p className="mt-1 text-xs text-[color:var(--color-text-muted)]">{r.uncertainty_label}</p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "AI", to: "/ai" }, { label: "Forecasting" }]}
        title="Demand forecasting"
        description="Deterministic moving-average demand estimates from eligible paid sales. Advisory only — never auto-creates POs or changes inventory. Accuracy is not backtested."
        actions={
          canGenerate ? (
            <Button onClick={() => void onGenerate()} disabled={generating || loading}>
              {generating ? "Refreshing…" : "Refresh forecasts"}
            </Button>
          ) : null
        }
      />

      <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 text-sm text-[color:var(--color-text-muted)]">
        {meta ? (
          <>
            Method <strong>{meta.method}</strong> · window {meta.input_window_days}d · horizons{" "}
            {meta.horizons.join("/")}d · lead default {meta.default_lead_time_days}d ·{" "}
            <strong>{meta.accuracy_note}</strong>
          </>
        ) : (
          "Loading forecast metadata…"
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="High risk rows" value={formatCount(kpis.high)} />
        <KpiCard label="Medium risk rows" value={formatCount(kpis.medium)} />
        <KpiCard label="Suggested reorder units" value={formatCount(kpis.reorder)} hint="Advisory totals only" />
        <KpiCard label="Sparse/new/zero rows" value={formatCount(kpis.sparse)} />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium">Search</label>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Product or SKU" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium">Horizon</label>
          <Select value={horizon} onChange={(e) => setHorizon(e.target.value)}>
            <option value="">All</option>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium">Risk</label>
          <Select value={risk} onChange={(e) => setRisk(e.target.value)}>
            <option value="">All</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="unknown">Unknown</option>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium">Warehouse ID</label>
          <Input
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value.replace(/\D/g, ""))}
            placeholder="Optional"
          />
        </div>
        <Button variant="secondary" onClick={() => void load()} disabled={loading}>
          Apply filters
        </Button>
      </div>

      {loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading forecasts…" />
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => String(r.id)}
          emptyTitle="No forecasts yet"
          emptyDescription="Refresh forecasts to generate advisory demand estimates from eligible sales."
        />
      )}
    </div>
  );
}
