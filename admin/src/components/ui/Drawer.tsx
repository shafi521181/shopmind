import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";

export function Drawer({
  open,
  title,
  children,
  onClose,
  side = "right",
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  side?: "right" | "left";
}) {
  const asideRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    asideRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-[rgb(23_23_23_/0.35)]"
        aria-label="Close drawer overlay"
        onClick={onClose}
      />
      <aside
        ref={asideRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        className={`absolute top-0 flex h-full w-full max-w-md flex-col bg-white shadow-[var(--shadow-md)] outline-none ${
          side === "right" ? "right-0" : "left-0"
        }`}
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <Button variant="ghost" onClick={onClose} aria-label="Close drawer">
            ✕
          </Button>
        </div>
        <div className="flex-1 overflow-auto px-4 py-4">{children}</div>
      </aside>
    </div>
  );
}
