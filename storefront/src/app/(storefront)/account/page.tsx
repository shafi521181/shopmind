import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { AccountDashboard, AccountShell } from "@/features/account/components";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <main className="pb-8 pt-6">
      <CmsEditorialBand slug="account-info-banner" />
      <AccountShell title="Your account">
        <AccountDashboard />
      </AccountShell>
    </main>
  );
}
