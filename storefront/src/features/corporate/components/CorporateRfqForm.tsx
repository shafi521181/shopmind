"use client";

import { useState } from "react";
import { submitCorporateRfq, validateRfqAttachment } from "@/services/corporate";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";

export function CorporateRfqForm() {
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [productNotes, setProductNotes] = useState("");
  const [quantity, setQuantity] = useState(10);
  const [file, setFile] = useState<File | null>(null);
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
        const fileError = validateRfqAttachment(file);
        if (fileError) {
          setLoading(false);
          setErrors({ file: fileError });
          setFormError(fileError);
          return;
        }
        const result = await submitCorporateRfq({
          companyName,
          contactName,
          email,
          phone,
          productNotes,
          quantity,
          fileName: file?.name,
          fileSize: file?.size,
        });
        setLoading(false);
        if (!result.ok) {
          setFormError(result.message);
          setErrors(result.fieldErrors ?? {});
          return;
        }
        setErrors({});
        setSuccess(`${result.message} Reference ${result.reference}.`);
      }}
    >
      <h2 className="text-[length:var(--text-headline-sm)] font-semibold">Request a quote</h2>
      <p className="text-[length:var(--text-label-md)] text-gray">
        Confirmation appears only after the adapter accepts this RFQ — not before.
      </p>
      <Input
        label="Company"
        name="company"
        required
        value={companyName}
        error={errors.companyName}
        onChange={(e) => setCompanyName(e.target.value)}
      />
      <Input
        label="Contact name"
        name="contact_name"
        required
        value={contactName}
        error={errors.contactName}
        onChange={(e) => setContactName(e.target.value)}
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
        label="Mobile"
        name="phone"
        type="tel"
        required
        value={phone}
        error={errors.phone}
        onChange={(e) => setPhone(e.target.value)}
      />
      <Input
        label="Estimated quantity"
        name="quantity"
        type="number"
        min={1}
        required
        value={quantity}
        error={errors.quantity}
        onChange={(e) => setQuantity(Number(e.target.value))}
      />
      <Textarea
        label="Products / requirements"
        name="products"
        required
        value={productNotes}
        error={errors.productNotes}
        onChange={(e) => setProductNotes(e.target.value)}
      />
      <label className="block text-[length:var(--text-label-md)] font-semibold">
        Attachment (optional, max 5MB — PDF/PNG/JPG/XLSX)
        <input
          type="file"
          className="mt-2 block w-full text-[length:var(--text-label-md)]"
          accept=".pdf,.png,.jpg,.jpeg,.xlsx,application/pdf,image/png,image/jpeg,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      {errors.file ? (
        <p className="text-error" role="alert">
          {errors.file}
        </p>
      ) : null}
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
        Submit RFQ
      </Button>
    </form>
  );
}
