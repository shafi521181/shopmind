import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { StatusBadge } from "@/components/commerce/StatusBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { KpiCard } from "@/components/ui/KpiCard";
import { BreakdownBarList, DailyTrendChart } from "@/components/ui/MiniCharts";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatMinor } from "@/lib/money";
import { unwrapPaginator, type ServerMeta } from "@/lib/paginator";
import {
  downloadAnalyticsCsv,
  fetchAnalyticsJobRuns,
  fetchCampaignAnalytics,
  fetchDashboard,
  fetchRollups,
  runRollup,
  type AnalyticsJobRun,
  type CampaignAnalyticsReport,
  type CampaignAnalyticsRow,
} from "@/services/analytics";
import type { AnalyticsDashboard } from "@/services/dashboard";
import {
  fetchAiUsage,
  fetchAiUsageSummary,
  listAiEvaluations,
  type AiEvaluationRun,
  type AiUsageLog,
  type AiUsageSummary,
} from "@/services/ai-ops";

function isoDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function previousWindow(from: string, to: string): { compare_from: string; compare_to: string } {
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  const spanDays = Math.max(1, Math.round((end - start) / 86_400_000) + 1);
  const prevEnd = new Date(start - 86_400_000);
  const prevStart = new Date(start - spanDays * 86_400_000);
  return {
    compare_from: prevStart.toISOString().slice(0, 10),
    compare_to: prevEnd.toISOString().slice(0, 10),
  };
}

function formatMetricValue(key: string, value: number): string {
  if (key.endsWith("_bps")) {
    return `${(value / 100).toFixed(2)}%`;
  }
  if (
    key.includes("_minor") ||
    key.includes("amount") ||
    key.includes("gmv") ||
    key.includes("revenue") ||
    key === "aov"
  ) {
    return formatMinor(value);
  }
  return formatCount(value);
}

function formatDelta(current?: number, previous?: number): string | undefined {
  if (current == null || previous == null || previous === 0) return undefined;
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const sign = pct >= 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}% vs prior`;
}

function AnalyticsToolbar({
  from,
  to,
  channel,
  compare,
  onChangeFrom,
  onChangeTo,
  onChangeChannel,
  onToggleCompare,
  onPreset,
  onRefresh,
  canExport,
  onExportCsv,
  exporting,
}: {
  from: string;
  to: string;
  channel: string;
  compare: boolean;
  onChangeFrom: (v: string) => void;
  onChangeTo: (v: string) => void;
  onChangeChannel: (v: string) => void;
  onToggleCompare: (v: boolean) => void;
  onPreset: (days: number) => void;
  onRefresh: () => void;
  canExport?: boolean;
  onExportCsv?: () => void;
  exporting?: boolean;
}) {
  return (
    <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: "7d", days: 6 },
          { label: "30d", days: 29 },
          { label: "90d", days: 89 },
        ].map((p) => (
          <Button
            key={p.label}
            variant="secondary"
            className="!px-2.5 !py-1.5 text-xs"
            onClick={() => onPreset(p.days)}
          >
            Last {p.label}
          </Button>
        ))}
      </div>
      <Input label="From" type="date" value={from} onChange={(e) => onChangeFrom(e.target.value)} />
      <Input label="To" type="date" value={to} onChange={(e) => onChangeTo(e.target.value)} />
      <Select
        label="Channel"
        value={channel}
        onChange={(e) => onChangeChannel(e.target.value)}
      >
        <option value="all">All channels</option>
        <option value="storefront">Storefront</option>
        <option value="pos">POS</option>
        <option value="b2b">B2B</option>
      </Select>
      <label className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-xs">
        <input
          type="checkbox"
          checked={compare}
          onChange={(e) => onToggleCompare(e.target.checked)}
        />
        Compare prior period
      </label>
      <Button variant="secondary" onClick={onRefresh}>
        Apply
      </Button>
      {canExport && onExportCsv ? (
        <Button onClick={onExportCsv} disabled={exporting}>
          {exporting ? "Exporting…" : "Export CSV"}
        </Button>
      ) : null}
    </div>
  );
}

function MetricCards({
  data,
  keys,
}: {
  data: AnalyticsDashboard;
  keys: string[];
}) {
  const available = keys.filter((k) => Object.prototype.hasOwnProperty.call(data.metrics ?? {}, k));
  const list = available.length > 0 ? available : Object.keys(data.metrics ?? {});

  if (list.length === 0) {
    return (
      <p className="surface-panel p-4 text-sm text-muted">
        No metrics recorded in this date window.
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {list.map((key) => {
        const def = data.definitions?.[key];
        const value = data.metrics[key] ?? 0;
        const prev = data.comparison?.metrics?.[key];
        return (
          <KpiCard
            key={key}
            label={def?.label ?? key.replace(/_/g, " ")}
            value={formatMetricValue(key, value)}
            trend={formatDelta(value, prev)}
            hint={def?.formula ?? def?.notes}
            source={def?.source ?? `${data.from} → ${data.to}`}
          />
        );
      })}
    </div>
  );
}

function useAnalyticsSlice(initialChannel = "all") {
  const { hasPermission } = useAuth();
  const { pushToast } = useUi();
  const canExport = hasPermission("analytics.export");
  const [from, setFrom] = useState(() => isoDateDaysAgo(29));
  const [to, setTo] = useState(() => isoDateDaysAgo(0));
  const [channel, setChannel] = useState(initialChannel);
  const [compare, setCompare] = useState(false);
  const [data, setData] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = { from, to, channel };
      if (compare) {
        const prev = previousWindow(from, to);
        params.compare_from = prev.compare_from;
        params.compare_to = prev.compare_to;
      }
      const res = await fetchDashboard(params);
      setData(res.data);
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      pushToast({ title: "Analytics failed", description: msg, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [channel, compare, from, pushToast, to]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const csv = await downloadAnalyticsCsv({ from, to, channel });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `shopmind-analytics-${from}-to-${to}-${channel}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast({ title: "CSV exported", tone: "success" });
    } catch (err) {
      pushToast({ title: "CSV export failed", description: errorMessage(err), tone: "error" });
    } finally {
      setExporting(false);
    }
  }

  function applyPreset(days: number) {
    setFrom(isoDateDaysAgo(days));
    setTo(isoDateDaysAgo(0));
  }

  return {
    from,
    to,
    channel,
    compare,
    setFrom,
    setTo,
    setChannel,
    setCompare,
    applyPreset,
    data,
    loading,
    error,
    reload: load,
    canExport,
    exporting,
    handleExportCsv,
  };
}

export function AnalyticsOverviewPage() {
  const s = useAnalyticsSlice("all");

  const definitionRows = useMemo(() => {
    if (!s.data?.definitions) return [];
    return Object.entries(s.data.definitions).map(([key, def]) => ({
      key,
      label: def?.label ?? key,
      source: def?.source ?? "—",
      formula: def?.formula ?? def?.notes ?? "—",
      value: formatMetricValue(key, s.data?.metrics?.[key] ?? 0),
    }));
  }, [s.data]);

  const trendPoints = useMemo(
    () =>
      (s.data?.daily_series ?? []).map((pt) => ({
        label: pt.day,
        value: pt.gmv_minor,
        formattedValue: formatMinor(pt.gmv_minor),
        secondaryLabel: `${formatCount(pt.orders_count)} orders`,
      })),
    [s.data],
  );

  const categoryBars = useMemo(
    () =>
      (s.data?.category_performance ?? []).map((c) => ({
        label: c.category_name,
        value: c.gmv,
        formattedValue: formatMinor(c.gmv),
        subLabel: `${formatCount(c.units)} units sold`,
      })),
    [s.data],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics" }]}
        title="Business analytics"
        description="Verified aggregations from non-cancelled, non-refunded orders and posted ledger settlements."
      />
      <AnalyticsToolbar
        from={s.from}
        to={s.to}
        channel={s.channel}
        compare={s.compare}
        onChangeFrom={s.setFrom}
        onChangeTo={s.setTo}
        onChangeChannel={s.setChannel}
        onToggleCompare={s.setCompare}
        onPreset={s.applyPreset}
        onRefresh={() => void s.reload()}
        canExport={s.canExport}
        onExportCsv={() => void s.handleExportCsv()}
        exporting={s.exporting}
      />
      {s.loading ? (
        <div className="surface-panel p-6">
          <Spinner label="Loading analytics…" />
        </div>
      ) : s.error ? (
        <ErrorState title="Unable to load analytics" description={s.error} onRetry={() => void s.reload()} />
      ) : s.data ? (
        <>
          <MetricCards
            data={s.data}
            keys={[
              "orders_placed_count",
              "orders_placed_gmv_minor",
              "recognized_revenue_amount_minor",
              "aov_minor",
              "payments_captured_amount_minor",
              "refunds_posted_amount_minor",
              "new_customers_count",
              "customer_repeat_rate_bps",
            ]}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <DailyTrendChart
              title="Daily GMV trend"
              subtitle={`Valid orders (${s.data.from} to ${s.data.to}, ${s.data.timezone})`}
              points={trendPoints}
            />
            <BreakdownBarList
              title="Category revenue share"
              subtitle="Top categories by non-cancelled order item GMV"
              items={categoryBars}
              emptyMessage="No category sales in this date range."
            />
          </div>
          {s.data.anti_double_count?.length ? (
            <section className="surface-panel p-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                Accounting & exclusion rules
              </h3>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted">
                {s.data.anti_double_count.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
                {s.data.limitations?.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </section>
          ) : null}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Metric formulas & source definitions</h3>
            <DataTable
              columns={[
                { id: "label", header: "Metric", cell: (r) => r.label },
                { id: "value", header: "Current value", cell: (r) => <span className="font-semibold tabular-nums">{r.value}</span> },
                { id: "formula", header: "Formula / rules", cell: (r) => r.formula },
                { id: "source", header: "Source table", cell: (r) => <Badge tone="neutral">{r.source}</Badge> },
              ]}
              rows={definitionRows}
              rowKey={(r) => r.key}
              pageSize={15}
            />
          </section>
        </>
      ) : null}
    </div>
  );
}

export function AnalyticsSalesPage() {
  const s = useAnalyticsSlice("storefront");
  const trendPoints = useMemo(
    () =>
      (s.data?.daily_series ?? []).map((pt) => ({
        label: pt.day,
        value: pt.gmv_minor,
        formattedValue: formatMinor(pt.gmv_minor),
        secondaryLabel: `${formatCount(pt.orders_count)} orders`,
      })),
    [s.data],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics", to: "/finance/analytics" }, { label: "Sales" }]}
        title="Sales & revenue analytics"
        description="Valid order volume, payment captures, refunds, and net recognized revenue."
      />
      <AnalyticsToolbar
        from={s.from}
        to={s.to}
        channel={s.channel}
        compare={s.compare}
        onChangeFrom={s.setFrom}
        onChangeTo={s.setTo}
        onChangeChannel={s.setChannel}
        onToggleCompare={s.setCompare}
        onPreset={s.applyPreset}
        onRefresh={() => void s.reload()}
        canExport={s.canExport}
        onExportCsv={() => void s.handleExportCsv()}
        exporting={s.exporting}
      />
      {s.loading ? (
        <Spinner label="Loading sales analytics…" />
      ) : s.error ? (
        <ErrorState title="Sales analytics failed" description={s.error} onRetry={() => void s.reload()} />
      ) : s.data ? (
        <>
          <MetricCards
            data={s.data}
            keys={[
              "orders_placed_count",
              "orders_placed_gmv_minor",
              "aov_minor",
              "payments_captured_amount_minor",
              "refunds_posted_amount_minor",
              "recognized_revenue_amount_minor",
              "settlements_received_amount_minor",
              "pos_sales_amount_minor",
            ]}
          />
          <DailyTrendChart
            title="Daily sales volume"
            subtitle="Non-cancelled, non-refunded orders per day"
            points={trendPoints}
          />
          <DataTable
            columns={[
              { id: "day", header: "Date", sortable: true, sortValue: (r) => r.day, cell: (r) => r.day },
              { id: "orders", header: "Orders", sortable: true, sortValue: (r) => r.orders_count, cell: (r) => formatCount(r.orders_count) },
              { id: "gmv", header: "GMV", sortable: true, sortValue: (r) => r.gmv_minor, cell: (r) => formatMinor(r.gmv_minor) },
            ]}
            rows={s.data.daily_series ?? []}
            rowKey={(r) => r.day}
            emptyTitle="No daily sales in this period"
            emptyDescription="When orders are placed, daily aggregates appear here."
          />
        </>
      ) : null}
    </div>
  );
}

export function AnalyticsProductsPage() {
  const s = useAnalyticsSlice("all");
  const productBars = useMemo(
    () =>
      (s.data?.product_performance ?? []).slice(0, 8).map((p) => ({
        label: p.product_name ? `${p.product_name} (${p.sku ?? p.product_variant_id})` : `Variant #${p.product_variant_id}`,
        value: p.gmv,
        formattedValue: formatMinor(p.gmv),
        subLabel: `${p.category_name ?? "Uncategorized"} · ${formatCount(p.units)} units`,
      })),
    [s.data],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics", to: "/finance/analytics" }, { label: "Products" }]}
        title="Product & category performance"
        description="Units sold and GMV by variant and category across non-cancelled orders."
      />
      <AnalyticsToolbar
        from={s.from}
        to={s.to}
        channel={s.channel}
        compare={s.compare}
        onChangeFrom={s.setFrom}
        onChangeTo={s.setTo}
        onChangeChannel={s.setChannel}
        onToggleCompare={s.setCompare}
        onPreset={s.applyPreset}
        onRefresh={() => void s.reload()}
        canExport={s.canExport}
        onExportCsv={() => void s.handleExportCsv()}
        exporting={s.exporting}
      />
      {s.loading ? (
        <Spinner label="Loading product performance…" />
      ) : s.error ? (
        <ErrorState title="Product analytics failed" description={s.error} onRetry={() => void s.reload()} />
      ) : s.data ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <BreakdownBarList
              title="Top products by GMV"
              items={productBars}
              emptyMessage="No product sales recorded in this window."
            />
            <BreakdownBarList
              title="Category performance"
              items={(s.data.category_performance ?? []).map((c) => ({
                label: c.category_name,
                value: c.gmv,
                formattedValue: formatMinor(c.gmv),
                subLabel: `${formatCount(c.units)} units`,
              }))}
              emptyMessage="No category sales recorded in this window."
            />
          </div>
          <DataTable
            columns={[
              { id: "sku", header: "SKU", filterable: true, filterValue: (r) => r.sku ?? String(r.product_variant_id), cell: (r) => r.sku ?? `#${r.product_variant_id}` },
              { id: "name", header: "Product", filterable: true, filterValue: (r) => r.product_name ?? "", cell: (r) => r.product_name ?? `Variant #${r.product_variant_id}` },
              { id: "category", header: "Category", cell: (r) => r.category_name ?? "—" },
              { id: "units", header: "Units", sortable: true, sortValue: (r) => r.units, cell: (r) => formatCount(r.units) },
              { id: "gmv", header: "GMV", sortable: true, sortValue: (r) => r.gmv, cell: (r) => formatMinor(r.gmv) },
            ]}
            rows={s.data.product_performance ?? []}
            rowKey={(r) => String(r.product_variant_id)}
            emptyTitle="No product sales"
            emptyDescription="No order lines matched the selected date range and channel."
          />
        </>
      ) : null}
    </div>
  );
}

export function AnalyticsCustomersPage() {
  const s = useAnalyticsSlice("all");

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics", to: "/finance/analytics" }, { label: "Customers" }]}
        title="Customer acquisition & retention"
        description="New customer registrations, paying customers, repeat-order retention, and B2B accounts."
      />
      <AnalyticsToolbar
        from={s.from}
        to={s.to}
        channel={s.channel}
        compare={s.compare}
        onChangeFrom={s.setFrom}
        onChangeTo={s.setTo}
        onChangeChannel={s.setChannel}
        onToggleCompare={s.setCompare}
        onPreset={s.applyPreset}
        onRefresh={() => void s.reload()}
      />
      {s.loading ? (
        <Spinner label="Loading customer analytics…" />
      ) : s.error ? (
        <ErrorState title="Customer analytics failed" description={s.error} onRetry={() => void s.reload()} />
      ) : s.data ? (
        <MetricCards
          data={s.data}
          keys={[
            "new_customers_count",
            "paid_customers_count",
            "repeat_customers_count",
            "customer_repeat_rate_bps",
            "orders_placed_count",
            "aov_minor",
          ]}
        />
      ) : null}
    </div>
  );
}

export function AnalyticsCampaignsPage() {
  const s = useAnalyticsSlice("all");
  const { pushToast } = useUi();
  const [campaignReport, setCampaignReport] = useState<CampaignAnalyticsReport | null>(null);
  const [campaignLoading, setCampaignLoading] = useState(true);
  const [campaignError, setCampaignError] = useState<string | null>(null);
  const [campaignIdFilter, setCampaignIdFilter] = useState("");

  const loadCampaigns = useCallback(async () => {
    setCampaignLoading(true);
    setCampaignError(null);
    try {
      const params: Record<string, string> = {
        from: s.from,
        to: s.to,
        channel: s.channel,
      };
      if (campaignIdFilter.trim()) params.campaign_id = campaignIdFilter.trim();
      const res = await fetchCampaignAnalytics(params);
      setCampaignReport(res.data);
    } catch (err) {
      setCampaignReport(null);
      setCampaignError(errorMessage(err));
      pushToast({ title: "Campaign attribution failed", description: errorMessage(err), tone: "error" });
    } finally {
      setCampaignLoading(false);
    }
  }, [s.from, s.to, s.channel, campaignIdFilter, pushToast]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const campaignCols: Column<CampaignAnalyticsRow>[] = [
    { id: "id", header: "ID", cell: (r) => String(r.campaign_id) },
    { id: "name", header: "Campaign", cell: (r) => r.name },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "orders", header: "Orders", cell: (r) => formatCount(r.attributed_orders_count) },
    { id: "discount", header: "Discount (BDT)", cell: (r) => formatMinor(r.discount_amount_minor) },
    { id: "gmv", header: "Attributed GMV (BDT)", cell: (r) => formatMinor(r.attributed_gmv_minor) },
    {
      id: "quality",
      header: "Impressions / Clicks",
      cell: (r) =>
        `${r.metric_quality?.impressions ?? "unavailable"} / ${r.metric_quality?.clicks ?? "unavailable"}`,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics", to: "/finance/analytics" }, { label: "Campaigns" }]}
        title="Campaigns & conversion funnel"
        description="Promotional discounts and per-campaign attribution from promotion_applications. Impressions/clicks/ROAS stay unavailable without ad logs."
      />
      <AnalyticsToolbar
        from={s.from}
        to={s.to}
        channel={s.channel}
        compare={s.compare}
        onChangeFrom={s.setFrom}
        onChangeTo={s.setTo}
        onChangeChannel={s.setChannel}
        onToggleCompare={s.setCompare}
        onPreset={s.applyPreset}
        onRefresh={() => {
          void s.reload();
          void loadCampaigns();
        }}
      />
      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <Input
          label="Campaign ID"
          value={campaignIdFilter}
          onChange={(e) => setCampaignIdFilter(e.target.value)}
          placeholder="Optional filter"
        />
        <Button variant="secondary" onClick={() => void loadCampaigns()}>
          Apply campaign filter
        </Button>
      </div>
      {s.loading ? (
        <Spinner label="Loading funnel metrics…" />
      ) : s.error ? (
        <ErrorState title="Campaign analytics failed" description={s.error} onRetry={() => void s.reload()} />
      ) : s.data ? (
        <MetricCards
          data={s.data}
          keys={[
            "campaign_discount_amount_minor",
            "conversion_rate_bps",
            "abandoned_carts_count",
            "orders_placed_gmv_minor",
            "orders_placed_count",
          ]}
        />
      ) : null}

      {campaignLoading ? (
        <Spinner label="Loading campaign attribution…" />
      ) : campaignError ? (
        <ErrorState title="Attribution failed" description={campaignError} onRetry={() => void loadCampaigns()} />
      ) : campaignReport ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Attributed orders"
              value={formatCount(campaignReport.totals.attributed_orders_count)}
            />
            <KpiCard
              label="Discount (tracked, BDT)"
              value={formatMinor(campaignReport.totals.discount_amount_minor)}
            />
            <KpiCard
              label="Attributed GMV (BDT)"
              value={formatMinor(campaignReport.totals.attributed_gmv_minor)}
            />
            <KpiCard
              label="Campaigns with attribution"
              value={formatCount(campaignReport.totals.campaigns_with_attribution)}
            />
          </div>
          <p className="text-xs text-muted">
            Settlement currency: {campaignReport.currency_code}. GMV counts each order once per campaign.
            Impressions/clicks/ROAS: {campaignReport.metric_quality?.impressions ?? "unavailable"}.
          </p>
          <DataTable
            columns={campaignCols}
            rows={campaignReport.campaigns}
            rowKey={(r) => String(r.campaign_id)}
            emptyTitle="No campaign attribution in this window"
            emptyDescription="Try another date range or campaign filter."
          />
        </div>
      ) : null}
    </div>
  );
}

export function AnalyticsAiPage() {
  const { pushToast } = useUi();
  const [usage, setUsage] = useState<AiUsageLog[]>([]);
  const [summary, setSummary] = useState<AiUsageSummary | null>(null);
  const [evals, setEvals] = useState<AiEvaluationRun[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const [u, sum, e] = await Promise.all([
          fetchAiUsage({ per_page: "50" }),
          fetchAiUsageSummary(),
          listAiEvaluations(),
        ]);
        setUsage(unwrapList(u.data));
        setSummary(sum.data);
        setEvals(unwrapList(e.data));
      } catch (err) {
        pushToast({ title: "AI analytics failed", description: errorMessage(err), tone: "error" });
      } finally {
        setLoading(false);
      }
    })();
  }, [pushToast]);

  const columns: Column<AiUsageLog>[] = [
    { id: "id", header: "ID", cell: (r) => String(r.id) },
    { id: "endpoint", header: "Endpoint", cell: (r) => r.endpoint ?? "—" },
    { id: "provider", header: "Provider", cell: (r) => r.provider ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "latency", header: "Latency", cell: (r) => (r.latency_ms != null ? `${r.latency_ms} ms` : "—") },
    {
      id: "tokens",
      header: "Tokens (in / out)",
      cell: (r) => `${r.prompt_tokens ?? 0} / ${r.completion_tokens ?? 0}`,
    },
  ];

  const evalCols: Column<AiEvaluationRun>[] = [
    { id: "ref", header: "Run ref", cell: (r) => r.run_ref ?? `#${r.id}` },
    { id: "dataset", header: "Dataset", cell: (r) => r.dataset_key ?? "—" },
    { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    { id: "cases", header: "Passed / Total", cell: (r) => `${r.passed_cases ?? 0} / ${r.total_cases ?? 0}` },
    {
      id: "grounding",
      header: "Grounding rate",
      cell: (r) => (r.grounding_pass_rate != null ? `${r.grounding_pass_rate}%` : "—"),
    },
    {
      id: "retrieval",
      header: "Retrieval hit",
      cell: (r) => (r.retrieval_hit_rate != null ? `${r.retrieval_hit_rate}%` : "—"),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics", to: "/finance/analytics" }, { label: "AI" }]}
        title="AI performance analytics"
        description="Recorded AI usage logs, token totals, and evaluation runs — zero fabricated scores or billing estimates."
      />
      {loading ? (
        <Spinner label="Loading AI analytics…" />
      ) : (
        <>
          {summary ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              <KpiCard label="Total AI requests" value={formatCount(summary.total_requests)} />
              <KpiCard label="Failed requests" value={formatCount(summary.failed_requests)} />
              <KpiCard label="Avg latency" value={`${summary.avg_latency_ms ?? 0} ms`} />
              <KpiCard label="Prompt tokens" value={formatCount(summary.prompt_tokens_total)} />
              <KpiCard label="Completion tokens" value={formatCount(summary.completion_tokens_total)} />
            </div>
          ) : null}
          {summary?.by_endpoint?.length ? (
            <BreakdownBarList
              title="AI requests by endpoint"
              items={summary.by_endpoint.map((f) => ({
                label: f.endpoint,
                value: f.total,
                formattedValue: `${formatCount(f.total)} calls`,
                subLabel: `${formatCount(f.failed)} failed · ${f.avg_latency_ms} ms avg`,
              }))}
            />
          ) : null}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Recent AI usage logs</h3>
            <DataTable columns={columns} rows={usage} rowKey={(r) => String(r.id)} />
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Evaluation runs</h3>
            <DataTable columns={evalCols} rows={evals} rowKey={(r) => String(r.id)} />
          </section>
        </>
      )}
    </div>
  );
}

export function AnalyticsExportsPage() {
  const { hasPermission } = useAuth();
  const canExport = hasPermission("analytics.export");
  const { pushToast } = useUi();
  const [rollups, setRollups] = useState<Array<Record<string, unknown>>>([]);
  const [meta, setMeta] = useState<ServerMeta | null>(null);
  const [page, setPage] = useState(1);
  const [jobs, setJobs] = useState<AnalyticsJobRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [from, setFrom] = useState(() => isoDateDaysAgo(29));
  const [to, setTo] = useState(() => isoDateDaysAgo(0));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, j] = await Promise.all([
        fetchRollups({ page: String(page) }),
        fetchAnalyticsJobRuns(),
      ]);
      const p = unwrapPaginator<Record<string, unknown>>(r);
      setRollups(p.rows);
      setMeta(p.meta);
      setJobs(unwrapList<AnalyticsJobRun>(j.data));
    } catch (err) {
      pushToast({ title: "Rollups failed", description: errorMessage(err), tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast]);

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Analytics", to: "/finance/analytics" }, { label: "Exports" }]}
        title="Exports, rollups & job runs"
        description="CSV analytics export and daily rollup execution history. Mutations require analytics.export."
        actions={
          canExport ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={running}
                onClick={() => {
                  void (async () => {
                    setRunning(true);
                    try {
                      await runRollup();
                      pushToast({ title: "Rollup complete", tone: "success" });
                      await load();
                    } catch (err) {
                      pushToast({ title: "Rollup failed", description: errorMessage(err), tone: "error" });
                    } finally {
                      setRunning(false);
                    }
                  })();
                }}
              >
                {running ? "Running…" : "Run today's rollup"}
              </Button>
              <Button
                onClick={() => {
                  void downloadAnalyticsCsv({ from, to, channel: "all" })
                    .then((csv) => {
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `shopmind-analytics-${from}-to-${to}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                      pushToast({ title: "CSV downloaded", tone: "success" });
                    })
                    .catch((err) =>
                      pushToast({ title: "Export failed", description: errorMessage(err), tone: "error" }),
                    );
                }}
              >
                Download CSV
              </Button>
            </div>
          ) : (
            <Badge tone="warn">Requires analytics.export</Badge>
          )
        }
      />

      <div className="surface-panel flex flex-wrap items-end gap-3 p-4">
        <Input label="CSV From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="CSV To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Daily analytics rollups</h3>
        <DataTable
          columns={[
            { id: "date", header: "Date", cell: (r) => String(r.rollup_date ?? "—") },
            { id: "channel", header: "Channel", cell: (r) => String(r.channel ?? "all") },
            { id: "metric", header: "Metric key", cell: (r) => String(r.metric_key ?? "—") },
            {
              id: "val",
              header: "Value",
              cell: (r) =>
                formatMetricValue(String(r.metric_key ?? ""), Number(r.metric_value ?? 0)),
            },
          ]}
          rows={rollups}
          rowKey={(r, ) => `${r.id ?? `${r.rollup_date}-${r.channel}-${r.metric_key}`}`}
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
          emptyTitle="No rollup rows yet"
          emptyDescription="Run today's rollup to populate materialized daily metrics."
        />
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Analytics job execution log</h3>
        <DataTable
          columns={[
            { id: "id", header: "Run", cell: (r) => `#${r.id}` },
            { id: "type", header: "Job type", cell: (r) => r.job_type },
            { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
            { id: "date", header: "Rollup date", cell: (r) => r.rollup_date ?? "—" },
            { id: "dur", header: "Duration", cell: (r) => (r.duration_ms != null ? `${r.duration_ms} ms` : "—") },
            {
              id: "when",
              header: "Finished",
              cell: (r) => (r.finished_at ? new Date(r.finished_at).toLocaleString() : "—"),
            },
          ]}
          rows={jobs}
          rowKey={(r) => r.id}
          loading={loading}
          emptyTitle="No analytics job runs recorded"
          emptyDescription="Job history populates when analytics rollups run."
        />
      </section>
    </div>
  );
}
