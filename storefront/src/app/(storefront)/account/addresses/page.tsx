import type { Metadata } from "next";
import {
  AccountShell,
  AddressesManager,
  LiveAddressesManager,
} from "@/features/account/components";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Addresses",
  robots: { index: false, follow: false },
};

export default function AddressesPage() {
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Saved addresses">
        {checkoutFixturesEnabled() ? <AddressesManager /> : <LiveAddressesManager />}
      </AccountShell>
    </main>
  );
}
