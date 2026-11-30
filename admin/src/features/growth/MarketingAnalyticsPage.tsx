import { useEffect, useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { KpiCard } from "@/components/ui/KpiCard";
import { BreakdownBarList } from "@/components/ui/MiniCharts";
import { Spinner } from "@/components/ui/Spinner";
import { useUi } from "@/context/UiContext";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatMinor } from "@/lib/money";
import { unwrapPaginator } from "@/lib/paginator";
import { fetchCampaignAnalytics, fetchDashboard } from "@/services/analytics";
import {
  listAbandonedCarts,
  listCampaigns,
  listCoupons,
  type Campaign,
} from "@/services/marketing";

export function MarketingAnalyticsPage() {
  const { pushToast } = useUi();
  const [loading, setLoading] = useState(true);
  const [campaignsTotal, setCampaignsTotal] = useState(0);
  const [activeTotal, setActiveTotal] = useState(0);
  const [flashTotal, setFlashTotal] = useState(0);
  const [couponsTotal, setCouponsTotal] = useState(0);
  const [abandonedTotal, setAbandonedTotal] = useState(0);
  const [discountMinor, setDiscountMinor] = useState(0);
  const [attributedGmvMinor, setAttributedGmvMinor] = useState(0);
  const [convBps, setConvBps] = useState(0);
  const [topCampaigns, setTopCampaigns] = useState<Campaign[]>([]);

  useEffect(() => {
    void (async () => {
      try {
        const [cAll, cActive, cFlash, coup, a, dash, attrib] = await Promise.all([
          listCampaigns({ per_page: "25" }),
          listCampaigns({ status: "active", per_page: "1" }),
          listCampaigns({ flash_only: "1", per_page: "1" }),
          listCoupons({ per_page: "1" }),
          listAbandonedCarts({ idle_hours: "24", per_page: "1" }),
          fetchDashboard({ channel: "all" }),
          fetchCampaignAnalytics({ channel: "all" }),
        ]);
        const campPage = unwrapPaginator<Campaign>(cAll);
        setCampaignsTotal(campPage.meta.total);
        setTopCampaigns(unwrapList<Campaign>(cAll.data));
        setActiveTotal(unwrapPaginator(cActive).meta.total);
        setFlashTotal(unwrapPaginator(cFlash).meta.total);
        setCouponsTotal(unwrapPaginator(coup).meta.total);
        setAbandonedTotal(unwrapPaginator(a).meta.total);
        setDiscountMinor(
          attrib.data.totals?.discount_amount_minor ??
            dash.data.metrics?.campaign_discount_amount_minor ??
            0,
        );
        setAttributedGmvMinor(attrib.data.totals?.attributed_gmv_minor ?? 0);
        setConvBps(dash.data.metrics?.conversion_rate_bps ?? 0);
      } catch (err) {
        pushToast({ title: "Marketing analytics failed", description: errorMessage(err), tone: "error" });
      } finally {
        setLoading(false);
      }
    })();
  }, [pushToast]);

  if (loading) {
    return (
      <div className="surface-panel p-6">
        <Spinner label="Loading marketing analytics…" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "Growth", to: "/growth/promotions" }, { label: "Analytics" }]}
        title="Marketing & promotional analytics"
        description="Server-paginated campaign counts, discount spend on valid orders, and abandoned-cart volume."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total campaigns" value={formatCount(campaignsTotal)} />
        <KpiCard label="Active campaigns" value={formatCount(activeTotal)} />
        <KpiCard label="Flash sales" value={formatCount(flashTotal)} />
        <KpiCard label="Coupons" value={formatCount(couponsTotal)} />
        <KpiCard label="Discounts on valid orders" value={formatMinor(discountMinor)} />
        <KpiCard label="Checkout conversion" value={`${(convBps / 100).toFixed(2)}%`} />
        <KpiCard label="Abandoned carts (24h)" value={formatCount(abandonedTotal)} />
      </div>
      <BreakdownBarList
        title="Campaigns by status"
        items={["active", "scheduled", "draft", "pending_approval", "paused", "ended"]
          .map((st) => {
            const count = topCampaigns.filter((c) => c.status === st).length;
            return { label: st.replace(/_/g, " "), value: count, formattedValue: formatCount(count) };
          })
          .filter((i) => i.value > 0)}
        emptyMessage="No campaigns found yet."
      />
    </div>
  );
}
