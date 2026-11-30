"use client";

import { useEffect, useRef, useState } from "react";
import { useLiveCart } from "@/providers/LiveCartProvider";
import { AiConciergeLauncher } from "./AiConciergeLauncher";
import { AiConciergePanel } from "./AiConciergePanel";
import { useConciergeChat } from "./useConciergeChat";

export function AiConcierge() {
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const chat = useConciergeChat();
  const cart = useLiveCart();

  useEffect(() => {
    if (open) return;
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    launcherRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        restoreFocus.current = true;
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) {
    return <AiConciergeLauncher ref={launcherRef} onOpen={() => setOpen(true)} />;
  }

  return (
    <AiConciergePanel
      customerName={chat.customerName}
      messages={chat.messages}
      followUpPrompts={chat.followUpPrompts}
      sending={chat.sending}
      error={chat.error}
      rateLimitedUntil={chat.rateLimitedUntil}
      provider={chat.provider}
      onClose={() => {
        restoreFocus.current = true;
        setOpen(false);
      }}
      onSend={chat.send}
      onCompare={(ids) => void chat.compare(ids)}
      onDismissError={chat.dismissError}
      onAdd={(variantId) => cart.addItem(variantId, 1).then(() => undefined)}
    />
  );
}
