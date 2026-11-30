import type { Metadata } from "next";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { ForgotPasswordForm } from "@/features/auth/components";

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <>
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Forgot password" },
        ]}
      />
      <main className="container-shop pb-24">
        <ForgotPasswordForm />
      </main>
    </>
  );
}
