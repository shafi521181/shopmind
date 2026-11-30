"use client";

import { useState } from "react";
import type { SectionRendererProps } from "@/cms/section-registry";
import { contentString } from "@/cms/section-utils";
import { env } from "@/config/env";

export function NewsletterSection({ section }: SectionRendererProps) {
  const content = section.content ?? {};
  const headline = contentString(content, "headline") || "Stay in the loop";
  const body = contentString(content, "body");
  const formKey = contentString(content, "form_key") || "newsletter";
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("idle");
    try {
      const res = await fetch(`${env.apiBaseUrl}/cms/forms/${encodeURIComponent(formKey)}/submit`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: { email, website: "" },
          source_page: typeof window !== "undefined" ? window.location.pathname : "/",
        }),
      });
      if (!res.ok) throw new Error("Submit failed");
      setStatus("ok");
      setMessage("Thanks — you’re on the list.");
      setEmail("");
    } catch {
      setStatus("err");
      setMessage("Could not subscribe right now. Try again later.");
    }
  }

  return (
    <section
      className="w-full px-margin-sm py-space-xl lg:px-margin"
      data-cms-section={section.key}
    >
      <div className="mx-auto max-w-2xl space-y-space-md rounded-xl bg-surface-container-lowest p-space-xl text-center shadow-sm">
        <h2 className="font-headline-lg text-headline-lg text-on-surface">{headline}</h2>
        {body ? <p className="font-body-md text-body-md text-on-surface-variant">{body}</p> : null}
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="flex-1 rounded-full bg-surface-container-low px-4 py-2.5 font-body-md text-body-md text-on-surface"
            aria-label="Email"
          />
          {/* honeypot intentionally omitted from UI; API accepts empty website */}
          <button
            type="submit"
            className="rounded-full bg-on-surface px-6 py-2.5 font-label-md text-label-md font-semibold text-surface"
          >
            Subscribe
          </button>
        </form>
        {status !== "idle" ? (
          <p
            className={`font-body-sm text-body-sm ${status === "ok" ? "text-primary" : "text-error"}`}
            role="status"
          >
            {message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
