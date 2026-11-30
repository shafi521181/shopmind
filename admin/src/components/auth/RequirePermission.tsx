import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";

export function RequirePermission({
  anyOf,
  children,
  title = "Permission required",
  description = "This action is gated by backend RBAC. Sidebar visibility is not authorization.",
}: {
  anyOf: string[];
  children: ReactNode;
  title?: string;
  description?: string;
}) {
  const { hasAnyPermission } = useAuth();
  if (!hasAnyPermission(anyOf)) {
    return <EmptyState title={title} description={description} />;
  }
  return <>{children}</>;
}
