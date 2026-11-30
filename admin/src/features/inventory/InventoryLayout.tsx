import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/commerce/inventory", label: "Dashboard", end: true },
  { to: "/commerce/inventory/stock", label: "SKU stock" },
  { to: "/commerce/inventory/warehouses", label: "Warehouses" },
  { to: "/commerce/inventory/movements", label: "Movements" },
  { to: "/commerce/inventory/adjustments", label: "Adjustments" },
  { to: "/commerce/inventory/reservations", label: "Reservations" },
  { to: "/commerce/inventory/transfers", label: "Transfers" },
  { to: "/commerce/inventory/purchase-orders", label: "Purchase orders" },
  { to: "/commerce/inventory/suppliers", label: "Suppliers" },
  { to: "/commerce/inventory/goods-receipts", label: "Goods receiving" },
  { to: "/commerce/inventory/cycle-counts", label: "Cycle counts" },
  { to: "/commerce/inventory/alerts", label: "Alerts" },
];

export function InventoryLayout() {
  return (
    <RequirePermission anyOf={["inventory.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
