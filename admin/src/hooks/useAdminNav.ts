import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { filterNavByPermissions, navigationGroups, resolveActiveNav } from "@/config/navigation";
import { useAuth } from "@/context/AuthContext";

/** Permission-filtered navigation plus the route-resolved active group/entry. */
export function useAdminNav() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  const permissionsKey = (user?.permissions ?? []).join("|");

  const groups = useMemo(
    () => filterNavByPermissions(navigationGroups, permissionsKey ? permissionsKey.split("|") : []),
    [permissionsKey],
  );
  const active = useMemo(() => resolveActiveNav(groups, { pathname, search, hash }), [groups, pathname, search, hash]);
  const activeGroup = active ? groups.find((g) => g.id === active.groupId) ?? null : null;

  return { groups, active, activeGroup };
}
