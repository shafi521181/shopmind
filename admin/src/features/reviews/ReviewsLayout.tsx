import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/content/reviews", label: "Moderation", end: true },
  { to: "/content/reviews/reporting", label: "Reporting" },
  { to: "/content/reviews/analytics", label: "Analytics" },
];

export function ReviewsLayout() {
  return (
    <RequirePermission anyOf={["catalog.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
