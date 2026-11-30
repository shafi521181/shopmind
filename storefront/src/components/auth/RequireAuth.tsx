"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStorefrontSession } from "@/features/account/use-storefront-session";
import { useAuth } from "@/providers/AuthProvider";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, ready, sessionExpired } = useStorefrontSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      const next = encodeURIComponent(pathname);
      router.replace(`/login?next=${next}`);
    }
  }, [ready, user, router, pathname]);

  if (!ready) {
    return <p className="container-shop py-16 text-gray">Checking session…</p>;
  }

  if (!user) {
    return (
      <div className="container-shop py-16">
        <EmptyState
          title={sessionExpired ? "Session expired" : "Sign in required"}
          description={
            sessionExpired
              ? "Your session ended. Sign in again to continue — guest shopping still works."
              : "This area is private to your account."
          }
          action={
            <Button onClick={() => router.push(`/login?next=${encodeURIComponent(pathname)}`)}>
              Sign in
            </Button>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
}

export function SessionExpiredBanner() {
  const { sessionExpired, logout } = useAuth();
  if (!sessionExpired) return null;
  return (
    <div className="border-b border-error/30 bg-white px-4 py-2 text-center text-[length:var(--text-label-md)] text-error">
      Session expired.{" "}
      <Link href="/login" className="font-semibold underline" onClick={logout}>
        Sign in again
      </Link>
    </div>
  );
}
