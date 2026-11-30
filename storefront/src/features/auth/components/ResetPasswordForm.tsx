"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function ResetPasswordForm() {
  const { resetPassword } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [token, setToken] = useState(searchParams.get("token") ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <form
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-border bg-white p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setFormError(null);
        const result = await resetPassword({ email, token, password });
        setLoading(false);
        if (!result.ok) {
          setFormError(result.message);
          setErrors(result.fieldErrors ?? {});
          return;
        }
        router.replace("/account");
      }}
    >
      <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">Reset password</h1>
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
        label="Reset token"
        name="token"
        autoComplete="one-time-code"
        required
        value={token}
        error={errors.token}
        onChange={(e) => setToken(e.target.value)}
      />
      <Input
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        error={errors.password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {formError ? (
        <p className="text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" fullWidth loading={loading} disabled={loading}>
        Update password
      </Button>
      <Link href="/login" className="block text-center font-semibold text-ai-violet">
        Back to sign in
      </Link>
    </form>
  );
}
