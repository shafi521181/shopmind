import type { Metadata } from "next";
import { AccountShell, OrdersList } from "@/features/account/components";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

export default function AccountOrdersPage() {
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Order history">
        <OrdersList />
      </AccountShell>
    </main>
  );
}
