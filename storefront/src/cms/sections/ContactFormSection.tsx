"use client";

import { useState } from "react";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentString } from "@/cms/section-utils";
import { env } from "@/config/env";

export function ContactFormSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Still need help?";
  const formKey = contentString(content, "form_key") || "contact";
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [feedback, setFeedback] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(`${env.apiBaseUrl}/cms/forms/${encodeURIComponent(formKey)}/submit`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: { email, message, website: "" },
          source_page: typeof window !== "undefined" ? window.location.pathname : "/help",
        }),
      });
      if (!res.ok) throw new Error("failed");
      setStatus("ok");
      setFeedback("Message received. Our team will follow up.");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("err");
      setFeedback("Could not send. Please try again or email support.");
    }
  }

  return (
    <section
      className="w-full bg-surface-container-low px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
    >
      <div className="mx-auto grid max-w-[1440px] gap-space-lg lg:grid-cols-2">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2>
          <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
            Submissions go to the CMS form definition — not a fabricated inbox.
          </p>
        </div>
        <form onSubmit={submit} className="space-y-3 rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
          <label className="block text-sm">
            <span className="mb-1 block font-label-sm text-label-sm text-on-surface-variant">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-surface-container-high bg-transparent px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-label-sm text-label-sm text-on-surface-variant">Message</span>
            <textarea
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-28 w-full rounded-md border border-surface-container-high bg-transparent px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="rounded-full bg-on-surface px-6 py-2.5 font-label-md text-label-md font-semibold text-surface"
          >
            Send message
          </button>
          {status !== "idle" ? (
            <p className={`text-sm ${status === "ok" ? "text-primary" : "text-error"}`} role="status">
              {feedback}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
