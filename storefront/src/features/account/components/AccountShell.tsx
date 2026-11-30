"use client";

import { AccountSidebar } from "./AccountSidebar";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useStorefrontSession } from "@/features/account/use-storefront-session";
import { Button } from "@/components/ui/Button";

export function AccountShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, logout } = useStorefrontSession();

  return (
    <RequireAuth>
      <div className="container-shop grid grid-cols-1 gap-8 pb-24 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-border bg-white p-4">
            <p className="text-[length:var(--text-label-sm)] text-outline">Signed in as</p>
            <p className="font-semibold text-charcoal">{user?.name}</p>
            <p className="text-[length:var(--text-label-md)] text-gray">{user?.email}</p>
            <Button size="sm" variant="ghost" className="mt-3" onClick={logout}>
              Log out
            </Button>
          </div>
          <div className="rounded-2xl border border-border bg-white p-3">
            <AccountSidebar />
          </div>
        </aside>
        <section className="lg:col-span-9">
          <h1 className="typo-editorial mb-6 text-[length:var(--text-headline-lg)]">{title}</h1>
          {children}
        </section>
      </div>
    </RequireAuth>
  );
}
