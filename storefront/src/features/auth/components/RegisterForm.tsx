"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function RegisterForm() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
        const result = await register({ name, email, password, phone });
        setLoading(false);
        if (!result.ok) {
          setFormError(result.message);
          setErrors(result.fieldErrors ?? {});
          return;
        }
        router.replace("/account");
      }}
    >
      <h1 className="typo-editorial text-[length:var(--text-headline-lg)]">Create account</h1>
      <p className="text-[length:var(--text-body-md)] text-gray">
        Guest wishlist items sync into your account after registration.
      </p>
      <Input
        label="Full name"
        name="name"
        autoComplete="name"
        required
        value={name}
        error={errors.name}
        onChange={(e) => setName(e.target.value)}
      />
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
        label="Mobile (optional)"
        name="tel"
        type="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        error={errors.password}
        hint="At least 8 characters"
        onChange={(e) => setPassword(e.target.value)}
      />
      {formError ? (
        <p className="text-[length:var(--text-label-md)] text-error" role="alert">
          {formError}
        </p>
      ) : null}
      <Button type="submit" fullWidth loading={loading} disabled={loading}>
        Create account
      </Button>
      <p className="text-[length:var(--text-label-md)]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-ai-violet">
          Sign in
        </Link>
      </p>
    </form>
  );
}
