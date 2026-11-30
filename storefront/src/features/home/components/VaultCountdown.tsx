"use client";

import { useEffect, useState } from "react";

function formatVaultRemaining(endsAt: string): string {
  const target = new Date(endsAt).getTime();
  if (Number.isNaN(target)) return "";
  const diff = Math.max(0, target - Date.now());
  if (diff === 0) return "00h : 00m : 00s";
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  return `${String(h).padStart(2, "0")}h : ${String(m).padStart(2, "0")}m : ${String(s).padStart(2, "0")}s`;
}

/** Campaign ends_at countdown — never invents a deadline. */
export function VaultCountdown({
  endsAt,
  onEnded,
}: {
  endsAt: string;
  onEnded?: () => void;
}) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    let ended = false;
    const tick = () => {
      const next = formatVaultRemaining(endsAt);
      setLabel(next);
      if (next === "00h : 00m : 00s" && !ended) {
        ended = true;
        onEnded?.();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [endsAt, onEnded]);

  return (
    <span
      className="font-price-display text-price-display tracking-wider text-secondary tabular-nums [font-feature-settings:'tnum'_1]"
      suppressHydrationWarning
    >
      {label || "—"}
    </span>
  );
}
