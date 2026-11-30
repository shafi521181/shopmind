import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/finance", label: "Dashboard", end: true },
  { to: "/finance/transactions", label: "Payments" },
  { to: "/finance/settlements", label: "Settlements" },
  { to: "/finance/reconciliation", label: "Bank / COD" },
  { to: "/finance/invoices", label: "Invoices" },
  { to: "/finance/credit-notes", label: "Credit notes" },
  { to: "/finance/refunds", label: "Refunds" },
  { to: "/finance/receivables", label: "Receivables" },
  { to: "/finance/chargebacks", label: "Chargebacks" },
  { to: "/finance/liabilities", label: "Liabilities" },
  { to: "/finance/profitability", label: "Profitability" },
  { to: "/finance/approvals", label: "Approvals" },
  { to: "/finance/reports", label: "Reports / export" },
];

export function FinanceLayout() {
  return (
    <RequirePermission anyOf={["finance.view", "finance.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
