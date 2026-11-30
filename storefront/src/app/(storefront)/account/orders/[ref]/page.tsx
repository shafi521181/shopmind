import type { Metadata } from "next";
import { AccountShell, OrderDetail } from "@/features/account/components";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ ref: string }> };

export default async function AccountOrderDetailPage({ params }: Props) {
  const { ref } = await params;
  return (
    <main className="pb-8 pt-6">
      <AccountShell title="Order details">
        <OrderDetail orderRef={decodeURIComponent(ref)} />
      </AccountShell>
    </main>
  );
}
