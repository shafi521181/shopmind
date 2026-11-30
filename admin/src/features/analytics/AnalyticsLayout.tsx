import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/finance/analytics", label: "Overview", end: true },
  { to: "/finance/analytics/sales", label: "Sales" },
  { to: "/finance/analytics/products", label: "Products" },
  { to: "/finance/analytics/customers", label: "Customers" },
  { to: "/finance/analytics/campaigns", label: "Campaigns" },
  { to: "/finance/analytics/ai", label: "AI performance" },
  { to: "/finance/analytics/exports", label: "Exports" },
];

export function AnalyticsLayout() {
  return (
    <RequirePermission anyOf={["analytics.view", "analytics.export"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
