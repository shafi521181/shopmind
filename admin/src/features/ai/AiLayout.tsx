import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/ai", label: "Dashboard", end: true },
  { to: "/ai/providers", label: "Providers / modes" },
  { to: "/ai/usage", label: "Usage & cost" },
  { to: "/ai/sessions", label: "Conversations" },
  { to: "/ai/evaluations", label: "Quality eval" },
  { to: "/ai/approvals", label: "Approvals / content" },
  { to: "/ai/search", label: "Search analytics" },
  { to: "/ai/recommendations", label: "Recommendations" },
  { to: "/ai/forecasting", label: "Forecasting" },
  { to: "/ai/incidents", label: "Incidents" },
];

export function AiLayout() {
  return (
    <RequirePermission anyOf={["ai.view", "ai.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
