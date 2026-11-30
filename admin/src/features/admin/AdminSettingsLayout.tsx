import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/admin/settings", label: "General", end: true },
  { to: "/admin/settings/payments", label: "Payments" },
  { to: "/admin/settings/tracking", label: "Tracking" },
  { to: "/admin/settings/shipping", label: "Shipping" },
  { to: "/admin/settings/notifications", label: "Notifications" },
  { to: "/admin/settings/localization", label: "Locale / currency" },
  { to: "/admin/settings/retention", label: "Retention" },
  { to: "/admin/settings/privacy", label: "Privacy" },
  { to: "/admin/settings/flags", label: "Feature flags" },
  { to: "/admin/settings/health", label: "System health" },
  { to: "/admin/settings/history", label: "Config history" },
  { to: "/admin/settings/security", label: "Security / MFA" },
  { to: "/admin/settings/sessions", label: "Sessions / devices" },
  { to: "/admin/settings/security-events", label: "Security events" },
  { to: "/admin/settings/audit", label: "Audit log" },
  { to: "/admin/settings/credentials", label: "API credentials" },
  { to: "/admin/settings/webhooks", label: "Webhooks" },
  { to: "/admin/settings/integrations", label: "Integrations" },
];

export function AdminSettingsLayout() {
  return (
    <RequirePermission anyOf={["settings.manage", "security.view", "security.manage", "audit.view"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
