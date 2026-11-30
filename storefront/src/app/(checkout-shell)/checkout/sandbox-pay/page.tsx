import type { Metadata } from "next";
import { Suspense } from "react";
import { SandboxPayView } from "@/features/checkout/components/SandboxPayView";

export const metadata: Metadata = {
  title: "Sandbox payment",
  description: "ShopMind sandbox payment simulator — not a real charge.",
  robots: { index: false, follow: false },
};

export default function SandboxPayPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading sandbox payment…</main>}>
      <SandboxPayView />
    </Suspense>
  );
}
