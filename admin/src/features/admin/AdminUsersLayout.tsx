import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/admin/users", label: "Staff directory", end: true },
  { to: "/admin/users/invitations", label: "Invitations" },
  { to: "/admin/users/teams", label: "Teams / depts" },
  { to: "/admin/users/rbac", label: "Roles" },
  { to: "/admin/users/matrix", label: "Permission matrix" },
  { to: "/admin/users/preview", label: "Effective perms" },
  { to: "/admin/users/access-reviews", label: "Access reviews" },
  { to: "/admin/users/sod", label: "SoD checks" },
  { to: "/admin/users/approvals", label: "Approval policies" },
  { to: "/admin/users/approval-queue", label: "Approval queue" },
];

export function AdminUsersLayout() {
  return (
    <RequirePermission anyOf={["users.view", "users.suspend", "settings.manage"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
