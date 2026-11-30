import type { Metadata } from "next";
import { Suspense } from "react";
import { CartRecoveryView } from "@/features/cart/components/CartRecoveryView";

export const metadata: Metadata = {
  title: "Restore your bag",
  description: "Securely restore items saved from your abandoned shopping bag.",
  robots: { index: false, follow: false },
};

export default function CartRecoverPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[720px] px-4 py-16">
          <p className="font-serif text-3xl text-on-surface">Welcome back</p>
          <p className="mt-3 text-on-surface-variant">Restoring your bag…</p>
        </main>
      }
    >
      <CartRecoveryView />
    </Suspense>
  );
}
