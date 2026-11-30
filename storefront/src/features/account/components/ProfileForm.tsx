"use client";

import { useState } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { getAccountProfile, saveAccountProfile } from "@/services/account";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function ProfileForm() {
  const { user } = useAuth();
  const { push } = useToast();
  const initial = user
    ? getAccountProfile(user.id, {
        userId: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      })
    : null;
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");

  if (!user || !initial) return null;

  return (
    <form
      className="max-w-lg space-y-4 rounded-2xl border border-border bg-white p-5"
      onSubmit={(e) => {
        e.preventDefault();
        saveAccountProfile({
          userId: user.id,
          email: user.email,
          name: name.trim(),
          phone: phone.trim() || undefined,
        });
        push({ title: "Profile saved", tone: "success" });
      }}
    >
      <Input label="Email" name="email" value={user.email} disabled hint="Email changes require backend verification." />
      <Input
        label="Name"
        name="name"
        value={name}
        required
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        label="Phone"
        name="tel"
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <Button type="submit">Save profile</Button>
    </form>
  );
}
