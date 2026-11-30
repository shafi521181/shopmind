import type { Metadata } from "next";
import { AccountShell, LiveProfileForm, ProfileForm } from "@/features/account/components";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Profile">
        {checkoutFixturesEnabled() ? <ProfileForm /> : <LiveProfileForm />}
      </AccountShell>
    </main>
  );
}
