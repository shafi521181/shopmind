import type { Metadata } from "next";
import { Suspense } from "react";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { ResetPasswordForm } from "@/features/auth/components";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Reset password" },
        ]}
      />
      <main className="container-shop pb-24">
        <Suspense fallback={<p className="text-gray">Loading…</p>}>
          <ResetPasswordForm />
        </Suspense>
      </main>
    </>
  );
}
