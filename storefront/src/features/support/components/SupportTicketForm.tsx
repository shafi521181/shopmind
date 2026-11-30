"use client";

import { useState } from "react";
import { submitSupportTicket } from "@/services/support";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";

export function SupportTicketForm({
  escalateFromAi = false,
}: {
  escalateFromAi?: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [orderRef, setOrderRef] = useState("");
  const [subject, setSubject] = useState(
    escalateFromAi ? "AI escalation — need human help" : "",
  );
  const [message, setMessage] = useState("");
  const [escalate, setEscalate] = useState(escalateFromAi);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  return (
    <form
      className="space-y-3 rounded-2xl border border-border bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setSuccess(null);
        setFormError(null);
        const result = await submitSupportTicket({
          name,
          email,
          orderRef: orderRef || undefined,
          subject,
          message,
          escalateFromAi: escalate,
        });
        setLoading(false);
        if (!result.ok) {
          setFormError(result.message);
          setErrors(result.fieldErrors ?? {});
          return;
        }
        setErrors({});
        setSuccess(`${result.message} Ticket ${result.ticketId}.`);
      }}
    >
      <h2 className="text-[length:var(--text-headline-sm)] font-semibold">
        {escalate ? "Escalate to human support" : "Contact support"}
      </h2>
      <Input
        label="Name"
        name="name"
        required
        value={name}
        error={errors.name}
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        label="Email"
        name="email"
        type="email"
        required
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        label="Order reference (optional)"
        name="order_ref"
        value={orderRef}
        onChange={(e) => setOrderRef(e.target.value)}
      />
      <Input
        label="Subject"
        name="subject"
        required
        value={subject}
        error={errors.subject}
        onChange={(e) => setSubject(e.target.value)}
      />
      <Textarea
        label="Message"
        name="message"
        required
        value={message}
        error={errors.message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <Checkbox
        label="This started from ShopMind AI — escalate to a human"
        checked={escalate}
        onChange={(e) => setEscalate(e.target.checked)}
      />
      {formError ? (
        <p className="text-error" role="alert">
          {formError}
        </p>
      ) : null}
      {success ? (
        <p className="text-success" role="status">
          {success}
        </p>
      ) : null}
      <Button type="submit" loading={loading} disabled={loading}>
        Submit request
      </Button>
    </form>
  );
}
