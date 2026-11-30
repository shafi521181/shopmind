"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { mobileAuthEnabled, socialLoginEnabled } from "@/config/auth";

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/account";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <form
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-border bg-white p-6 shadow-[var(--shadow-card)]"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setFormError(null);
        const result = await login(email, password);
        setLoading(false);
        if (!result.ok) {
          setFormError(result.message);
          setErrors(result.fieldErrors ?? {});
          return;
        }
        router.replace(next.startsWith("/") ? next : "/account");
      }}
    >
      <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">Sign in</h1>
      <p className="text-[length:var(--text-body-md)] text-gray">
        Email authentication via development adapter. Production uses backend sessions
        (Sanctum) — passwords are never stored in plaintext.
      </p>
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        error={errors.password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {formError ? (
        <p className="text-[length:var(--text-label-md)] text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" fullWidth loading={loading} disabled={loading}>
        Sign in
      </Button>
      <div className="flex flex-wrap justify-between gap-2 text-[length:var(--text-label-md)]">
        <Link href="/forgot-password" className="font-semibold text-ai-violet">
          Forgot password
        </Link>
        <Link href="/register" className="font-semibold text-charcoal">
          Create account
        </Link>
      </div>
      {mobileAuthEnabled() ? (
        <p className="text-[length:var(--text-label-sm)] text-outline">
          Mobile OTP is enabled by configuration.
        </p>
      ) : (
        <p className="text-[length:var(--text-label-sm)] text-outline">
          Mobile OTP sign-in is hidden until the backend provider is enabled.
        </p>
      )}
      {socialLoginEnabled() ? null : (
        <p className="text-[length:var(--text-label-sm)] text-outline">
          Social login is not configured.
        </p>
      )}
    </form>
  );
}
