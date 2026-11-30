import type { Metadata } from "next";
import Link from "next/link";
import { AccountShell } from "@/features/account/components";
import { LiveReturnsList } from "@/features/account/components/LiveAccount";
import { checkoutFixturesEnabled } from "@/lib/integration-mode";

export const metadata: Metadata = {
  title: "Returns",
  robots: { index: false, follow: false },
};

export default function ReturnsPage() {
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Returns & refunds">
        {checkoutFixturesEnabled() ? null : <LiveReturnsList />}
        {checkoutFixturesEnabled() ? (
        <div className="rounded-2xl border border-border bg-white p-5 text-[length:var(--text-body-md)] text-gray">
          <p>
            Start a return from an order detail page. Policy copy and refund status come from
            backend/CMS — this entry point does not invent approvals.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/account/orders" className="font-semibold text-ai-violet">
              Choose an order
            </Link>
            <Link href="/help" className="font-semibold text-charcoal">
              Help center
            </Link>
          </div>
        </div>
        ) : null}
      </AccountShell>
    </main>
  );
}
