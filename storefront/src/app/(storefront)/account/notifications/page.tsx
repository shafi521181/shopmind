import type { Metadata } from "next";
import {
  AccountShell,
  LiveNotificationsForm,
  NotificationsForm,
} from "@/features/account/components";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Notifications",
  robots: { index: false, follow: false },
};

export default function NotificationsPage() {
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Notification preferences">
        {checkoutFixturesEnabled() ? <NotificationsForm /> : <LiveNotificationsForm />}
      </AccountShell>
    </main>
  );
}
