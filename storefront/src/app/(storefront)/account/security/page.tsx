import type { Metadata } from "next";
import { AccountShell, SecurityPanel } from "@/features/account/components";

export const metadata: Metadata = {
  title: "Security",
  robots: { index: false, follow: false },
};

export default function SecurityPage() {
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Security">
        <SecurityPanel />
      </AccountShell>
    </main>
  );
}
