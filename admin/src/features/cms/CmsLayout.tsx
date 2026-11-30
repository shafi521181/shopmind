import { Outlet } from "react-router-dom";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CommerceSubnav } from "@/components/commerce/CommerceSubnav";

const items = [
  { to: "/content/cms", label: "Pages", end: true },
  { to: "/content/cms/homepage", label: "Homepage" },
  { to: "/content/cms/global-sections", label: "Global sections" },
  { to: "/content/cms/articles", label: "Editorial / blog" },
  { to: "/content/cms/media", label: "Media" },
  { to: "/content/cms/navigation", label: "Navigation" },
  { to: "/content/cms/forms", label: "Forms" },
  { to: "/content/cms/schedules", label: "Schedules" },
  { to: "/content/cms/seo", label: "SEO & Redirects" },
  { to: "/content/cms/localization", label: "Localization" },
];

export function CmsLayout() {
  return (
    <RequirePermission anyOf={["cms.manage", "cms.publish", "cms.view"]}>
      <div className="space-y-4">
        <CommerceSubnav items={items} />
        <Outlet />
      </div>
    </RequirePermission>
  );
}
