"use client";

import Link from "next/link";
import { getSecuritySettings } from "@/services/account";
import { useAuth } from "@/providers/AuthProvider";
import { Button } from "@/components/ui/Button";

export function SecurityPanel() {
  const { logout } = useAuth();
  const settings = getSecuritySettings();

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-white p-5">
      <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Account security</h2>
      <p className="text-[length:var(--text-body-md)] text-gray">{settings.sessionsNote}</p>
      <ul className="list-disc space-y-1 pl-5 text-[length:var(--text-body-md)] text-gray">
        <li>Opaque session id only in sessionStorage (fixture)</li>
        <li>Passwords stored as salted hashes in the fixture user registry</li>
        <li>No JWT/access tokens in localStorage</li>
        <li>Production must use backend httpOnly cookies and server ownership checks</li>
      </ul>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/forgot-password"
          className="inline-flex h-11 items-center rounded-full border border-border px-4 font-semibold"
        >
          Change password
        </Link>
        <Button variant="secondary" onClick={logout}>
          Log out everywhere (this device)
        </Button>
      </div>
    </div>
  );
}
