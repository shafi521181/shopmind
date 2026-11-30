"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Accordion({
  items,
  className,
  type = "single",
}: {
  items: { id: string; title: string; content: ReactNode }[];
  className?: string;
  type?: "single" | "multiple";
}) {
  const [open, setOpen] = useState<string[]>([]);
  const baseId = useId();

  const toggle = (id: string) => {
    setOpen((prev) => {
      const isOpen = prev.includes(id);
      if (type === "single") return isOpen ? [] : [id];
      return isOpen ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  return (
    <div className={cn("divide-y divide-border rounded-xl border border-border bg-white", className)}>
      {items.map((item) => {
        const isOpen = open.includes(item.id);
        const panelId = `${baseId}-${item.id}-panel`;
        const buttonId = `${baseId}-${item.id}-button`;
        return (
          <div key={item.id}>
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3 text-left text-[length:var(--text-label-lg)] font-semibold"
                onClick={() => toggle(item.id)}
              >
                {item.title}
                <span aria-hidden className="text-ai-violet">
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            {isOpen ? (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className="px-4 pb-4 text-[length:var(--text-body-md)] text-gray"
              >
                {item.content}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
