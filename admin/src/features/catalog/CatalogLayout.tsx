import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/commerce/catalog/products", label: "Products", end: false },
  { to: "/commerce/catalog/products/new", label: "Create", end: true },
  { to: "/commerce/catalog/categories", label: "Categories" },
  { to: "/commerce/catalog/brands", label: "Brands" },
  { to: "/commerce/catalog/attributes", label: "Attributes" },
  { to: "/commerce/catalog/media", label: "Media" },
  { to: "/commerce/catalog/bulk", label: "Bulk" },
];

export function CatalogLayout() {
  return (
    <RequirePermission anyOf={["catalog.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
