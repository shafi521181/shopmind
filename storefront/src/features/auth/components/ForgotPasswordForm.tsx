"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function ForgotPasswordForm() {
  const { requestReset } = useAuth();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [demoToken, setDemoToken] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <form
      className="mx-auto max-w-md space-y-4 rounded-2xl border border-border bg-white p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);
        setDemoToken(undefined);
        const result = await requestReset(email);
        setLoading(false);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setMessage(result.message);
        setDemoToken(result.demoResetToken);
      }}
    >
      <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">Forgot password</h1>
      <p className="text-[length:var(--text-body-md)] text-gray">
        We’ll send reset instructions if the account exists. Responses stay generic to avoid
        account enumeration.
      </p>
      <Input
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {error ? (
        <p className="text-error" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-success" role="status">
          {message}
        </p>
      ) : null}
      {demoToken ? (
        <p className="rounded-xl bg-surface-low p-3 text-[length:var(--text-label-md)]">
          Fixture demo token (local QA only):{" "}
          <code className="font-semibold">{demoToken}</code>
          <br />
          <Link
            href={`/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(demoToken)}`}
            className="font-semibold text-ai-violet"
          >
            Continue to reset
          </Link>
        </p>
      ) : null}
      <Button type="submit" fullWidth loading={loading} disabled={loading}>
        Send reset link
      </Button>
      <Link href="/login" className="block text-center font-semibold text-ai-violet">
        Back to sign in
      </Link>
    </form>
  );
}
