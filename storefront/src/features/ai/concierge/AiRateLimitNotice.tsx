"use client";

import { useEffect, useState } from "react";

export function AiRateLimitNotice({ until }: { until: number | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [until]);

  if (!until) return null;
  const seconds = Math.max(0, Math.ceil((until - now) / 1000));
  if (seconds <= 0) return null;
  return (
    <p role="status" className="rounded-lg bg-secondary-fixed px-space-sm py-1.5 font-label-sm text-label-sm text-on-secondary-fixed">
      Too many requests. Wait {seconds}s before sending again. Your draft is kept.
    </p>
  );
}
