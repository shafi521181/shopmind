import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/customers", label: "Directory", end: true },
  { to: "/customers/segments", label: "Segments" },
  { to: "/customers/campaigns", label: "Campaigns" },
  { to: "/customers/inbox", label: "Inbox" },
];

export function CrmLayout() {
  return (
    <RequirePermission anyOf={["crm.view", "crm.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
