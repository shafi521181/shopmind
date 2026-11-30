import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/growth/promotions", label: "Campaigns", end: true },
  { to: "/growth/promotions/builder", label: "Builder" },
  { to: "/growth/promotions/coupons", label: "Coupons" },
  { to: "/growth/promotions/flash", label: "Flash sales" },
  { to: "/growth/promotions/automation", label: "Automation" },
  { to: "/growth/promotions/abandoned", label: "Abandoned carts" },
  { to: "/growth/promotions/analytics", label: "Analytics" },
  { to: "/growth/loyalty", label: "Loyalty" },
  { to: "/growth/loyalty/referrals", label: "Referrals" },
  { to: "/growth/loyalty/gift-cards", label: "Gift cards" },
];

export function GrowthLayout() {
  return (
    <RequirePermission anyOf={["promotions.manage", "loyalty.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
