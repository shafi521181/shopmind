import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/customers/b2b", label: "Accounts", end: true },
  { to: "/customers/b2b/rfqs", label: "RFQ inbox" },
  { to: "/customers/b2b/quotations", label: "Quotations" },
  { to: "/customers/b2b/pricing", label: "Corporate pricing" },
  { to: "/customers/b2b/receivables", label: "Receivables" },
];

export function B2bLayout() {
  return (
    <RequirePermission anyOf={["b2b.view", "b2b.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
